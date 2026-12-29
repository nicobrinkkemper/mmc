import { safeSnakecase } from "../../src/utils/safeSnakecase.js";

type Row = {
  batchNumber: string;
  order: string;
  levelName: { value: string; slug: string };
  makerName: { value: string; slug: string };
};
type Kind = "level" | "maker";

export type MissingImage = {
  kind: Kind;
  name: string;
  /** where the spreadsheet uses it */
  usedBy: string;
  /** a file name that will match */
  expected: string;
  /** an unused file with nearly the same name, probably a typo */
  similar?: string;
};

const editDistance = (a: string, b: string): number => {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    previous = current;
  }
  return previous[b.length];
};

/**
 * Compares the spreadsheet with the image files, and returns every level and
 * maker without an image, so they can all be fixed in one go.
 */
export const findMissingImages = (
  rows: Row[],
  files: Record<Kind, string[]>
): MissingImage[] =>
  (["level", "maker"] as const).flatMap((kind) => {
    const names = new Map(
      rows.map((row) => [row[`${kind}Name`].slug, row] as const)
    );
    const bySlug = new Map(
      files[kind].map((file) => [
        safeSnakecase(file.replace(/\.[^.]+$/, "")),
        file,
      ])
    );
    const unused = [...bySlug].filter(([slug]) => !names.has(slug));

    return [...names]
      .filter(([slug]) => !bySlug.has(slug))
      .map(([slug, row]) => {
        const [closest] = unused
          .map(([other, file]) => ({ file, distance: editDistance(slug, other) }))
          .filter(({ distance }) => distance <= Math.ceil(slug.length / 4))
          .sort((a, b) => a.distance - b.distance);
        return {
          kind,
          name: row[`${kind}Name`].value,
          usedBy: `batch ${row.batchNumber}, level ${row.order}`,
          expected: slug + (closest?.file.match(/\.[^.]+$/)?.[0] ?? ".png"),
          ...(closest && { similar: closest.file }),
        };
      });
  });

export const formatMissingImages = (missing: MissingImage[], folder: string) =>
  [
    `${missing.length} image${missing.length === 1 ? "" : "s"} not found, the theme logo is shown instead:`,
    ...missing.flatMap(({ kind, name, usedBy, expected, similar }) => [
      `  - ${kind} "${name}" (${usedBy})`,
      similar
        ? `      rename ${folder}/${kind}/${similar} to ${expected}, if that is the one`
        : `      add ${folder}/${kind}/${expected} (or .jpg, .jpeg, .webp)`,
    ]),
    `  That is fine while a level is still being made. Otherwise add the images, or correct the name in the spreadsheet.`,
  ].join("\n");
