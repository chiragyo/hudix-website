# Hudix Pro website

Marketing site for the Hudix Pro Android app (`com.hudix.pro`): home, features, three guides, privacy policy, terms and a 404 page. Static HTML, CSS and a little JavaScript. No dependencies, cookies, analytics or third-party requests.

## Commands

Needs Node 18 or newer. There is nothing to install.

| Command | What it does |
| --- | --- |
| `npm run build` | Builds `src/` into `dist/` |
| `npm run check` | Builds, then checks links, anchors, images, headings, titles and structured data, and lists what is still to fill in |
| `npm run release` | The same, but fails while anything is still to fill in. Run it before going live |
| `npm run deploy` | Checks, then publishes to GitHub Pages |
| `npm run serve` | Previews `dist/` at http://localhost:4173 |

`dist/` is generated and not committed. All links are relative, so the site works at a domain root or in a subfolder.

## Settings

Everything below is in `site.config.json`.

- **`play`**: the app has been on Google Play since 25 December 2026, so `live` is `true` and every button links to the store. Keep `price`, `priceCurrency` and `priceLabel` the same as the Play listing: they appear on the home page and in the structured data. `developer` is the developer name shown on Play.
- **`app.version`**: the version live on Google Play, used in the structured data.
- **`siteUrl`**: the site's address, used for canonical links, the share image and the sitemap. The `SITE_URL` environment variable overrides it.
- **`legal`**: details on the privacy and terms pages. They were written from the app's code and are not legal advice, so have a lawyer review them.

## Reviews

`src/data/reviews.json` is empty because the app had no Google Play reviews when last checked (31 December 2026), and the section stays hidden while it is. Add only genuine Play reviews, copied word for word, each with its link. Do not add ratings to the structured data.

## When the app changes

- Once the new version is live on Google Play, update `app.version` and `app.minAndroid` in `site.config.json`.
- Check the features page, the FAQ and the privacy policy against the new release, especially permissions, network requests, Firebase events (the app’s `docs/ANALYTICS.md`) and backup behaviour. Change `legal.effectiveDate` whenever a policy changes.
- Replace screenshots if the screens changed, and `icon-*`, `favicon.ico` and the `i-mark` symbol if the icon changed.

## Images

- `screen-*`: real captures of Hudix Pro 1.13.0 on an Android emulator. The games in them are made-up samples.
- `store-*`, `operator-*`, `scene-*`: artwork from the app repository's store listing and resources.
- The HUD demo on the home page shows sample readings and says so.
- Exo 2 is self-hosted under the SIL Open Font License (`src/assets/fonts/Exo2-OFL.txt`).

## Layout

```
site.config.json   settings to fill in
build.mjs          templates to dist/
check.mjs          site checks
deploy.sh          publishes to GitHub Pages
src/pages/         one HTML file per page, with its title and description at the top
src/partials/      layout, header, footer, icons
src/assets/        CSS, JavaScript, font, images
src/data/          reviews
```

## Deploying

The site is hosted on GitHub Pages at https://chiragyo.github.io/hudix-website/. Commit your changes, then run `npm run deploy`. It checks the site and publishes `dist/` to the `gh-pages` branch, which GitHub Pages serves. A failed check stops the publish. Pushing to `main` alone does not update the live site.

To use your own domain, set it in the repository's Pages settings and change `siteUrl` in `site.config.json`. In a subfolder address, search engines ignore `robots.txt`, so submit `sitemap.xml` in Google Search Console yourself.

If you move to another host, update `legal.hostingProvider`, which the privacy policy names.
