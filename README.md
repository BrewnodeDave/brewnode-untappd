# brewnode-untappd

A single-page, client-side dashboard that displays stats from your Untappd check-in history.

## Usage

1. Get your data: sign in to untappd.com on the web, open your account's **Export Data** option
   (an Untappd Supporter feature) and download it in **JSON** format. Then save it as `untappd-export.json` next to `index.html`
   (or use the "Load another file" picker in the page).
2. Serve the folder, since the page fetches the export file:

   ```sh
   python3 -m http.server
   ```

3. Open <http://localhost:8000/>.

All processing happens in the browser; nothing is uploaded.

## Features

- KPIs plus year-by-year, top breweries, venues, style families and countries
- Highest rated, most checked in, strongest beers and your rating distribution
- Alcohol consumption: units per month and weekday, heaviest days, weekly limit
- Check-ins by hour and serving type
- Configurable serving sizes (bottle, can, cask, draft, nitro), day-start hour and period;
  settings are saved in `localStorage`

## WordPress plugin

[wordpress-plugin/brewnode-untappd/](wordpress-plugin/brewnode-untappd) provides the same dashboard as a plugin.

1. Zip the `brewnode-untappd` folder and upload it via Plugins → Add New → Upload Plugin, then activate it.
2. Add the shortcode `[untappd_stats]` to a page or post. Visitors choose their own export file.
3. Optionally preload an export with `[untappd_stats src="https://example.com/untappd-export.json"]`.

Like the standalone page, everything is processed in the browser.

## Deployment

Every push to `main` publishes `index.html` to Netlify via
[.github/workflows/netlify.yml](.github/workflows/netlify.yml). Add these repository secrets
(Settings → Secrets and variables → Actions):

- `NETLIFY_AUTH_TOKEN`: a Netlify personal access token
- `NETLIFY_SITE_ID`: the site's ID (Site configuration → Site details)

## License

[Beerware](LICENSE) — if we meet some day and you think this is worth it, you can buy me a beer.
