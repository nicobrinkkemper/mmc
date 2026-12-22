
import { ClientClickable } from "../components/Clickable.client.js";
import { aboutSectionSlug } from "../copy/default/aboutSlug.js";
import { absoluteURL, baseURL } from "../config/env.js";
import { levels, siteName, themes } from "../config/themeConfig.js";
import { isKeyOf } from "../utils/isKeyOf.js";
import { pickRequired } from "../utils/pickRequired.js";
import { getAdjacent } from "./getAdjacent.js";
import { getTheme } from "./getTheme.js";
import { getThemeInfo } from "./getThemeInfo.js";

type ThemeImages = Record<string, { src?: string } | undefined>;

const warnMissingImage = (theme: string, key: string) =>
  console.warn(`Theme ${theme} has no image "${key}", leaving it out`);

/**
 * `{ [field]: url }` for a theme image, or `{}` with a warning when the theme
 * lacks it: one missing image must not take down the whole page.
 */
const imageURL = (
  theme: string,
  images: ThemeImages | undefined,
  key: string,
  field = key
): Record<string, string> => {
  const src = images?.[key]?.src;
  if (!src) {
    warnMissingImage(theme, key);
    return {};
  }
  return { [field]: absoluteURL(src) };
};

const mapAdjacent = (
  theme: string,
  { images }: { images?: ThemeImages },
  path = ""
) => {
  const logo = images?.["logo_simple_small"] ?? images?.["logo_small"];
  if (!logo) warnMissingImage(theme, "logo_small");
  return {
    exists: true,
    value: {
      pathInfo: {
        to: path,
      },
      images: logo ? { logo } : {},
    },
  };
};

export const getStaticData: GetStaticDataFn = async (pathInfo, options) => {
  const theme = pathInfo.theme;

  if (!options) {
    return await getTheme(theme);
  }
  const levelData = pickRequired(await getTheme(theme), ["batches", "images"]);
  const { images, batches } = levelData;
  const optionEntries = Object.entries(options) as [
    Extract<keyof typeof options, string>,
    string[] | true
  ][];
  if (optionEntries.length === 0) {
    return { ...levelData, pathInfo };
  }
  const batchIndex =
    pathInfo.params.batchNumber !== ""
      ? levelData.batches.findIndex(
          (batch: any) => batch.batchNumber === pathInfo.params.batchNumber
        )
      : -1;

  const batch = batchIndex !== -1 ? levelData.batches[batchIndex] : null;

  const levelIndex =
    pathInfo.params.order !== ""
      ? batch!.levels.findIndex(
          (level: any) => level.order === pathInfo.params.order
        )
      : -1;

  const level = levelIndex !== -1 ? batch!.levels[levelIndex] : null;

  const result = {
    ...levelData,
    pathInfo,
  } as any;

  // build & validate result via options object
  try {
    for (let [option, value] of optionEntries) {
      if (isKeyOf(option, result)) {
        continue;
      }
      switch (option) {
        case "batch": {
          if (!batch) break;
          result.batch = batch;
          if (!result.batch.toBatch) {
            console.warn("toBatch is not set");
            result.batch.toBatch = baseURL(
              `${pathInfo.theme}/${levels}/${batch.batchNumber}`
            );
          }
          if (value === true) {
            // the default value for batch is to get the adjacent
            value = ["adjacent"];
          }
          for (let nestedOption of value) {
            if (nestedOption in result.batch) {
              continue;
            }
            switch (nestedOption) {
              case "adjacent": {
                result.batch.adjacent = getAdjacent(
                  batches as never,
                  batchIndex
                ).adjacent;
                if (
                  result.batch.adjacent.next.exists &&
                  !result.batch.adjacent.next.value.toBatch
                ) {
                  console.warn("toBatch is not set");
                  result.batch.adjacent.next.value.toBatch = baseURL(
                    `${pathInfo.theme}/${levels}/${result.batch.adjacent.next.value.batchNumber}`
                  );
                }
                if (
                  result.batch.adjacent.prev.exists &&
                  !result.batch.adjacent.prev.value.toBatch
                ) {
                  console.warn("toBatch is not set");
                  result.batch.adjacent.prev.value.toBatch = baseURL(
                    `${pathInfo.theme}/${levels}/${result.batch.adjacent.prev.value.batchNumber}`
                  );
                }
                break;
              }
              default: {
                if (!isKeyOf(nestedOption, batch!)) {
                  console.warn(
                    `Unhandled batch option ${option}.${nestedOption}`
                  );
                  result[option][nestedOption] = value;
                }
              }
            }
          }
          break;
        }
        case "level": {
          if (!level) break;
          result.level = level;
          if (value === true) {
            // the default value for level is to get the adjacent
            value = ["adjacent"];
          }
          for (let nestedOption of value) {
            if (nestedOption in result.level) {
              continue;
            }
            switch (nestedOption) {
              case "adjacent": {
                result.level.adjacent = getAdjacent<
                  Exclude<typeof batch, null>["levels"]
                >(batch!.levels, levelIndex).adjacent;
                break;
              }
              default: {
                if (!isKeyOf(nestedOption, level!)) {
                  console.warn(
                    `Unhandled level option ${option}.${nestedOption}`
                  );
                  result[option][nestedOption] = nestedOption;
                }
              }
            }
          }
          break;
        }
        case "adjacent": {
          const { adjacent } = getAdjacent(themes, pathInfo.theme);
          result.adjacent = {
            next:
              adjacent.next.exists === true
                ? mapAdjacent(
                    adjacent.next.value,
                    await getTheme(adjacent.next.value),
                    `/${adjacent.next.value}${pathInfo.path}`
                  )
                : adjacent.next,
            prev:
              adjacent.prev.exists === true
                ? mapAdjacent(
                    adjacent.prev.value,
                    await getTheme(adjacent.prev.value),
                    `/${adjacent.prev.value}${pathInfo.path}`
                  )
                : adjacent.prev,
          };
          break;
        }
        case "images": {
          if (value === true) {
            break;
          }
          for (let nestedOption of value) {
            if (nestedOption in result.images) {
              continue;
            }
            warnMissingImage(theme, nestedOption);
          }
          break;
        }
        case "clickable":
          if (!result.clickable) {
            try {
              result.clickable = ClientClickable;
            } catch (error) {
              console.error("Error loading ClientClickable:", error);
            }
          }
          break;
        case "small": {
          result.small = true;
          break;
        }
        case "pathInfo": {
          result.pathInfo = pathInfo;
          break;
        }
        case "info": {
          result.info = getThemeInfo(theme);
          break;
        }
        case "accordion": {
          // Native <details>/<summary>: collapse behavior with no JS, so it
          // works on the statically served page before (or entirely without)
          // hydration — same philosophy as the :target-driven About modal.
          // preExpanded opens the theme's "What is X?" section by default —
          // computed with the SAME slug function AboutItem derives ids with,
          // from the same heading text every About variant renders.
          const { caps } = getThemeInfo(theme);
          result.accordion = {
            accordion: "div",
            accordionItem: "details",
            accordionItemHeading: "summary",
            accordionItemButton: "div",
            accordionItemPanel: "div",
            preExpanded: [aboutSectionSlug(`What is ${caps}?`)],
          } satisfies AccordionProps;
          break;
        }
        case "updated": {
          result.updated = new Date().toISOString();
          break;
        }
        case "published": {
          result.published = new Date().toISOString();
          break;
        }
        case "favicons": {
          result.favicons = {
            ...imageURL(theme, images, "favicon_512x512"),
            ...imageURL(theme, images, "favicon_192x192"),
            ...imageURL(theme, images, "favicon_64x64"),
            ...imageURL(theme, images, "favicon"),
          };
          break;
        }
        case "image": {
          Object.assign(
            result,
            imageURL(theme, images, "favicon_512x512", "image")
          );
          break;
        }
        case "title": {
          result.title = `${pathInfo.theme} | ${siteName}`;
          break;
        }
        case "description": {
          result.description = `${pathInfo.theme} | ${siteName}`;
          break;
        }
        case "url": {
          result.url = absoluteURL(pathInfo.to);
          break;
        }
        case "tags": {
          result.tags = [
            "Mario Maker 2",
            "Mario Maker Community Levels",
            "Mario Anniversary",
          ];
          break;
        }
        case "contentType": {
          result.contentType = "text/html; charset=UTF-8";
          break;
        }
        case "category": {
          result.category = "gaming";
          break;
        }
        case "twitter": {
          result.twitter = "summary";
          break;
        }
        default:
          console.warn(
            `Option ${option} is required but has no case for ${
              pathInfo.to
            }. Available options: ${Object.keys(result).join(", ")}`
          );
          result[option] = value;
      }
    }
  } catch (error) {
    console.trace(error);
    console.error("getStaticData error", {
      options,
      keys: Object.keys(result),
    });
    throw error;
  }
  return result;
};
