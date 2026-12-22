# Hudix Pro website

Marketing site for the Hudix Pro Android app (`com.hudix.pro`): home, features, three guides, privacy policy, terms and a 404 page. Static HTML, CSS and a little JavaScript. No dependencies, cookies, analytics or third-party requests.

## Commands

Needs Node 18 or newer. There is nothing to install.

| Command | What it does |
| --- | --- |
| `npm run build` | Builds `src/` into `dist/` |
| `npm run check` | Builds, then checks links, anchors, images, headings, titles and structured data, and lists what is still to fill in |
| `npm run release` | The same, but fails while anything is still to fill in. Run it before going live |
| `npm run serve` | Previews `dist/` at http://localhost:4173 |

`dist/` is generated and not committed. All links are relative, so the site works at a domain root or in a subfolder.

## Before launch

Everything below is set in `site.config.json`.

1. **`siteUrl`**: the final address, for example `https://your-domain.example`. Until it is set there are no canonical links, share image or sitemap. The `SITE_URL` environment variable overrides it.
2. **`legal`**: developer name, contact email, postal address, court city (Gujarat), hosting provider and effective date. Empty fields show as highlighted placeholders on the privacy and terms pages.
3. Have a lawyer review `src/pages/privacy/` and `src/pages/terms/`. They were written from the app's code and are not legal advice.
4. **When the app is public on Google Play**, set `play.live` to `true`. Every "Coming soon" button becomes a Play Store link. Set `play.price` only if it matches the Play listing.

## Reviews

`src/data/reviews.json` is empty because the app has no Google Play reviews yet, and the section stays hidden while it is. Add only genuine Play reviews, copied word for word, each with its link. Do not add ratings to the structured data.

## When the app changes

- Update `app.version` and `app.minAndroid` in `site.config.json`.
- Check the features page, the FAQ and the privacy policy against the new release, especially permissions, network requests and backup behaviour.
- Replace screenshots if the screens changed.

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
src/pages/         one HTML file per page, with its title and description at the top
src/partials/      layout, header, footer, icons
src/assets/        CSS, JavaScript, font, images
src/data/          reviews
```

## Deploying

No host is configured. Any static host works: build with `npm run build`, publish `dist/`, and serve `404.html` for missing pages. The hosting provider named in the privacy policy must match the one used.
