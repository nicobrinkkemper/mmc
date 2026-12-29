import { expect, it } from "vitest";
import { addLevelImages } from "../startup/csv/addLevelImages.js";

const image = (src: string) =>
  ({ src, srcSet: src, width: 1, height: 1, aspectRatio: "1:1" }) as never;
const row = {
  levelName: { value: "New", slug: "new", thumbnailSlug: "new_thumbnail" },
  makerName: { value: "Ann", slug: "ann" },
} as never;

it("shows the stand-in for a level without images", () => {
  const { images } = addLevelImages({ maker: { ann: image("ann") } }, { image: image("logo"), thumbnail: image("logo_small") })(row);
  expect(images.level.src).toBe("logo");
  expect(images.levelThumbnail.src).toBe("logo_small");
  expect(images.maker.src).toBe("ann");
});
