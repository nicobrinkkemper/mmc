import { describe, expect, it } from "vitest";
import {
  findMissingImages,
  formatMissingImages,
} from "../startup/csv/findMissingImages.js";

const row = (order: string, level: string, maker: string) => ({
  batchNumber: "1",
  order,
  levelName: { value: level, slug: level.toLowerCase().replace(/\W+/g, "_") },
  makerName: { value: maker, slug: maker.toLowerCase().replace(/\W+/g, "_") },
});
const rows = [row("1", "Big-Big Switches", "Ann"), row("2", "Lava Run", "Ann")];

describe("findMissingImages", () => {
  it("finds nothing when every image is there", () => {
    const level = ["Big-Big_Switches.PNG", "lava_run.jpg"];
    expect(findMissingImages(rows, { level, maker: ["Ann.png"] })).toEqual([]);
  });

  it("lists every missing image, a shared maker once", () => {
    const missing = findMissingImages(rows, { level: [], maker: [] });
    expect(missing.map(({ expected }) => expected)).toEqual([
      "big_big_switches.png",
      "lava_run.png",
      "ann.png",
    ]);
  });

  it("points at an unused file with nearly the same name", () => {
    const missing = findMissingImages(rows, {
      level: ["Big-Big_Switchs.jpg", "Lava_Run.png"],
      maker: ["Ann.png"],
    });
    expect(missing).toHaveLength(1);
    expect(formatMissingImages(missing, "images")).toContain(
      "rename images/level/Big-Big_Switchs.jpg to big_big_switches.jpg"
    );
  });
});
