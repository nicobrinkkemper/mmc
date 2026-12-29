# Adding a theme

Every celebration (4ymm, 5ymm, … 10mmc) is a theme. A theme has a name, a tab
in the published spreadsheet, a folder of images, a CSS module and some
optional copy. This guide adds a theme called `11mmc`; swap in your own name.

The theme name is used in URLs (`/11mmc/levels/`), folder names and file names.
Keep it short and lowercase.

## 1. Make a spreadsheet tab

Add a tab for the theme to the published spreadsheet (the link is in
`src/config/spreadsheetCsvLink.ts`). Copy the header row from an earlier tab.
These columns are required:

`order`, `batchNumber`, `levelName`, `makerName`, `description`, `tags`,
`nationality`, `difficulty`, `difficultyName`, `releaseDate`, `levelCode`,
`makerId`

These are optional: `makerDescription` (markdown), `batchName` and
`batchDescription`. Without a `batchName` a batch is called "Week N".

Note the tab's gid. It is the number after `gid=` in the address bar when the
tab is open. An empty tab is fine to start with: the site builds and the theme
shows no levels yet.

## 2. Add the config entry

In `src/config/themeConfig.ts`, add an entry to `themeConfig`, after the
newest theme:

```ts
createConfig({
  theme: "11mmc",
  gid: 492584831,
  weekTrailers: [],
}),
```

`weekTrailers` holds one YouTube video id per batch, in batch order (the part
after `v=` in a YouTube link). Leave it empty until there are trailers.

The `Theme` type is derived from this list, so TypeScript reports anything
the next steps still lack.

## 3. Add the images

Put the source images in `resizeImages/public/11mmc/`. The data script resizes
them into `public/11mmc/`, which is generated and not committed. Use these
file names:

| File | What it is |
| --- | --- |
| `logo.png` | the main logo |
| `logo_simple.png` | the simpler logo |
| `logo_special.png` | the special logo |
| `favicon.png` | the tab icon (square) |
| `illustration.png` | the illustration on the home page |
| `level/<Level_Name>.png` | one screenshot per level |
| `maker/<Maker_Name>.png` | one Mii picture per maker |
| `batch/batch-<N>.png` | optional, one picture per batch |

Any other file at the top of the folder (a border, a background) is resized
too, and you can use it from the CSS.

Level and maker images are matched to the spreadsheet by name. Spaces and
punctuation become underscores, and case does not matter: the level
"Big-Big P-switches" matches `level/Big-Big_P-switches.jpg`. When images are
missing, the data script lists all of them with the file to add or rename. That
theme then keeps its earlier generated data, and the other themes are still
updated.

Images used only in CSS, without resizing, go in `resizeImages/src/assets/11mmc/`.

## 4. Add the route

Copy an earlier theme's route folder:

```sh
cp -r src/app/10mmc src/app/11mmc
```

Then change `src/app/11mmc/route.tsx` to import the new CSS module
(`../../css/11mmc.module.css`) and change its comment. The other files in
the folder only re-export the shared pages in `src/app/$theme/`, so they need
no changes.

## 5. Add the styles

Create `src/css/11mmc.module.css` with a `.Theme` class. The fastest start is a
copy of the previous theme's file:

```sh
cp src/css/10mmc.module.css src/css/11mmc.module.css
```

The file sets CSS variables (colors, fonts, card borders, backgrounds) and
nothing else. Point the image URLs at `/11mmc/…`, for example
`url("/11mmc/border-3x.webp")`. The resized names are in
`src/data/generated/11mmc.images.json` once step 7 has run.

## 6. Add the copy (optional)

The welcome text, the about page and the credits come from `src/copy/`. A theme
without its own copy uses `src/copy/default/`. To start with the defaults:

```ts
// src/copy/11mmc/index.ts
export {};
```

and add the line below to `src/copy/index.ts`:

```ts
export * as _11mmc from "./11mmc/index.js";
```

To write your own, look at `src/copy/10mmc/`: export `Welcome`, `About` or
`Credits` from the theme's `index.ts`, and leave out the ones that should
stay default.

## 7. Generate the data

```sh
npm run startup
```

This downloads every theme's tab, resizes the images and writes
`src/data/generated/11mmc.json`, `11mmc.images.json`, `11mmc.ts` and the
barrels next to them. Commit the generated files: the build reads them, and
does not download anything itself.

The script also rewrites the other themes' files. Keep those changes only if
the spreadsheet changed for them on purpose.

## 8. Look at it

```sh
npx vite
```

Open `/11mmc/`, `/11mmc/levels/` and `/11mmc/credits/`.

## 9. Make it the main theme (when it launches)

The home page (`/`) and the 404 page show the main theme. To switch:

- `mainTheme` in `src/config/themeConfig.ts`
- the layout import in `src/app/page.tsx` and in `src/app/404/route.tsx`
  (`./10mmc/route.js` → `./11mmc/route.js`)

Switch only once the theme has levels.
