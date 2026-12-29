import { merge } from "lodash-es";
import path from "node:path";
import { resizeImages } from "./resizeImages.mjs";

export async function resizeFolders(): Promise<ResizeImageStructure> {
  const resizeInfo = await resizeImages();
  const entries = Object.entries(resizeInfo);
  if (!entries.length) throw new Error("No images found in ./resizeImages");
  const directoryGrouping = [
    ...entries.map(([group, value]) => {
      const [resized, versions, images] = group.split(path.sep);
      return {
        [resized || "resized"]: {
          [versions || "versions"]: {
            [images || "images"]: value,
          },
        },
      };
    }),
  ];

  return merge({}, ...directoryGrouping) as ResizeImageStructure;
}
