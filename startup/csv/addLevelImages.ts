/**
 * Adds the images to a level. A level can be in the spreadsheet before its
 * images are made: it shows the stand-in until then.
 */
export const addLevelImages =
  (
    images: Partial<Pick<Images[Theme], "level" | "maker">>,
    standIn: { image: ResizedImage; thumbnail: ResizedImage }
  ) =>
  <T extends CsvParseResult>(row: T): T & { images: LevelImages } => {
    const levelImage = images.level?.[row.levelName.slug] ?? standIn.image;
    const levelThumbnailImage =
      images.level?.[row.levelName.thumbnailSlug] ?? standIn.thumbnail;
    const makerImage = images.maker?.[row.makerName.slug] ?? standIn.image;
    return {
      ...row,
      images: {
        level: {
          width: levelImage.width,
          height: levelImage.height,
          aspectRatio: levelImage.aspectRatio,
          srcSet: levelImage.srcSet,
          src: levelImage.src,
          alt: `Level screenshot of ${row.levelName.value}`,
          className: row.makerName.slug + "_level",
        },
        levelThumbnail: {
          width: levelThumbnailImage.width,
          height: levelThumbnailImage.height,
          aspectRatio: levelThumbnailImage.aspectRatio,
          srcSet: levelThumbnailImage.srcSet,
          src: levelThumbnailImage.src,
          alt: `Level thumbnail of ${row.levelName.value}`,
          className: row.makerName.slug + "_thumbnail",
        },
        maker: {
          width: makerImage.width,
          height: makerImage.height,
          aspectRatio: makerImage.aspectRatio,
          srcSet: makerImage.srcSet,
          src: makerImage.src,
          alt: `Mii picture of: ${row.makerName.value}`,
          className: row.makerName.slug + "_maker",
        },
      },
    };
  };
