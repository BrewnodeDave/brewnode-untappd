# brewnode-untappd

A single-page, client-side dashboard that displays stats from your Untappd check-in history.

## Usage

1. Export your check-in data from Untappd and save it as `untappd-export.json` next to `index.html`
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

## License

[Beerware](LICENSE) — if we meet some day and you think this is worth it, you can buy me a beer.
