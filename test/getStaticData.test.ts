import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getStaticData } from "../src/data/getStaticData.js";
import { getTheme } from "../src/data/getTheme.js";
import { getThemePathInfo } from "../src/data/getThemePathInfo.js";

vi.mock("../src/data/getTheme.js", () => ({ getTheme: vi.fn() }));

const image = (name: string) => ({ src: `/9mmc/${name}.webp` });
const withImages = (images: Record<string, unknown>) =>
  vi.mocked(getTheme).mockResolvedValue({ batches: [], images } as never);
const load = (options: Record<string, unknown>): Promise<any> =>
  getStaticData(getThemePathInfo("/9mmc/credits"), options as never);

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

const expectWarning = (theme: string, key: string) =>
  expect(warn).toHaveBeenCalledWith(
    expect.stringMatching(new RegExp(`${theme} .*"${key}"`))
  );

test("leaves out missing favicons and image, and warns per key", async () => {
  withImages({ logo: image("logo") });
  // the page props request the images by name before the favicons
  const data = await load({
    images: ["logo", "favicon"],
    favicons: true,
    image: true,
  });

  expect(data.favicons).toEqual({});
  expect(data).not.toHaveProperty("image");
  expect(data.images).toEqual({ logo: image("logo") });
  for (const key of [
    "favicon_512x512",
    "favicon_192x192",
    "favicon_64x64",
    "favicon",
  ]) {
    expectWarning("9mmc", key);
  }
});

test("keeps the favicons that do exist", async () => {
  withImages({
    favicon: image("favicon"),
    favicon_512x512: image("favicon-512x512"),
  });
  const data = await load({ favicons: true, image: true });

  expect(Object.keys(data.favicons).sort()).toEqual([
    "favicon",
    "favicon_512x512",
  ]);
  expect(data.favicons.favicon).toMatch(/^https?:.*\/9mmc\/favicon\.webp$/);
  expect(data.image).toBe(data.favicons.favicon_512x512);
});

test("leaves out a missing logo of the adjacent themes", async () => {
  withImages({});
  const data = await load({ adjacent: true });

  expect(data.adjacent.prev.value.images).toEqual({});
  expect(data.adjacent.next.value.images).toEqual({});
  expectWarning("8mmc", "logo_small");
  expectWarning("10mmc", "logo_small");
});
