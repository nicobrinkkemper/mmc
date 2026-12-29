import { access, readdir } from "node:fs/promises";
import {
  generatedFolder,
  isValidTheme,
  themeConfig,
  themes,
} from "../src/config/themeConfig.js";
import {
  findMissingImages,
  formatMissingImages,
} from "./csv/findMissingImages.js";
import { levelData, parseLevels } from "./csv/levelData.mjs";
import { writeFile } from "./file/writeFile.mjs";
import { writeJson } from "./file/writeJson.mjs";
import { resizeFolders } from "./resize/resizeFolders.mjs";
import { resizeConfig } from "./resizeConfig.mjs";

const generateJsonBarrel = (entries: string[], fileName: string) =>
  entries
    .map(
      (theme) =>
        `export {default as _${theme}} from "./${
          "themes" === fileName || isValidTheme(fileName)
            ? theme
            : `${theme}.${fileName}`
        }.json" with { type: "json" };`
    )
    .join("\n");

const writeThemeJson = async (theme: string, images: any, fileName: string) =>
  await writeJson(
    images,
    `${generatedFolder}/${
      theme === fileName ? theme : `${theme}.${fileName}`
    }.json`
  );

const listFiles = (folder: string) =>
  readdir(folder).catch((e) => {
    if (e.code === "ENOENT") return [];
    throw e;
  });

const processThemeData = async (
  themeConfig: ThemeConfig<Theme>,
  resizedPublic: ResizeImageStructure["public"]
) => {
  const { theme } = themeConfig;
  const folder = `${resizeConfig.inputPath}/public/${theme}`;
  const csv = await themeConfig.fetchCsv();
  if (csv === undefined) throw new Error("the spreadsheet was not downloaded");

  const levels = parseLevels(csv);
  const [level, maker] = await Promise.all([
    listFiles(`${folder}/level`),
    listFiles(`${folder}/maker`),
  ]);
  const missing = findMissingImages(levels, { level, maker });

  const images = resizedPublic[theme];
  // every page of the theme uses the logo
  const { logo, logo_small } = (images?.images ?? {}) as Partial<
    Record<string, ResizedImage>
  >;
  if (!logo || !logo_small)
    throw new Error(`the main logo is missing: add ${folder}/logo.png`);

  return {
    data: {
      ...levelData(themeConfig, images, levels, {
        image: logo,
        thumbnail: logo_small,
      }),
      images: images["images"],
    },
    note: missing.length
      ? `${theme}: ${formatMissingImages(missing, folder)}`
      : undefined,
  };
};

/**
 * One theme with a problem should not stop the others: it keeps the data that
 * was generated last time. Returns false when there is no such data.
 */
const updateTheme = async (
  config: ThemeConfig<Theme>,
  resizedPublic: ResizeImageStructure["public"]
): Promise<{ usable: boolean; problem?: string; note?: string }> => {
  const { theme } = config;
  const file = `${generatedFolder}/${theme}.json`;
  try {
    const { data, note } = await processThemeData(config, resizedPublic);
    await writeJson(data, file);
    await writeThemeJson(theme, resizedPublic[theme], "images");
    return { usable: true, note };
  } catch (e) {
    const usable = await access(file).then(
      () => true,
      () => false
    );
    const reason = e instanceof Error ? e.message : String(e);
    const result = usable
      ? `${theme} was not updated, it keeps the data generated earlier.`
      : `${theme} has no data yet, the site can not be built with it.`;
    return { usable, problem: `${result}\n${reason}` };
  }
};

const main = async () => {
  let problems: string[] = [];
  let notes: string[] = [];
  try {
    const resizedFolders = await resizeFolders();
    const {
      public: publicFolders,
      src: { assets: assetFolders },
    } = resizedFolders;

    await Promise.all([
      // Process theme data
      Promise.all(
        themeConfig.map((config) => updateTheme(config, publicFolders))
      ).then(async (results) => {
        problems = results.flatMap(({ problem }) => problem ?? []);
        notes = results.flatMap(({ note }) => note ?? []);
        if (results.some(({ usable }) => !usable)) {
          process.exitCode = 1;
          return;
        }
        await writeFile(
          generateJsonBarrel(themes, "themes"),
          `${generatedFolder}/themes.ts`
        );
        for (let theme of themes) {
          await writeFile(
            generateJsonBarrel([theme], theme),
            `${generatedFolder}/${theme}.ts`
          );
        }
      }),
      // Handle public images
      Promise.all(
        Object.entries(publicFolders)
          // updateTheme writes those of the themes
          .filter(([folder]) => !isValidTheme(folder))
          .map(([folder, images]) => writeThemeJson(folder, images, "images"))
      ).then(() =>
        writeFile(
          generateJsonBarrel(Object.keys(publicFolders), "images"),
          `${generatedFolder}/images.ts`
        )
      ),
      // Handle assets
      Promise.all(
        Object.entries(assetFolders).map(([theme, images]) =>
          writeThemeJson(theme, images, "assets")
        )
      ).then(() =>
        writeFile(
          generateJsonBarrel(Object.keys(assetFolders), "assets"),
          `${generatedFolder}/assets.ts`
        )
      ),
    ]);
  } catch (e) {
    process.exitCode = 1;
    console.error(e);
    console.error("\nStartup failed, see the error above.");
    return;
  }
  // last, so the resize output does not push it off the screen
  for (const note of notes) console.warn(`\n${note}`);
  for (const problem of problems) console.error(`\n${problem}`);
  console.log(
    problems.length
      ? `\nDone, with ${problems.length} of ${themes.length} themes not updated. Fix the above and run "npm run startup" again.`
      : "Done"
  );
};

main();
