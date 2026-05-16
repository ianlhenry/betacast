# BetaCast

Aggregate outdoor planning websites for a single GPS location. Pick a point on the map (or enter lat/lon), and browse pre-loaded embeds for weather, snow, and air quality.

## Run locally

Install dependencies first (required once). If you see `vite: command not found`, you skipped this step.

```bash
cd ~/repos/outdoor-planner
npm install
npm run dev
```

If you see `SyntaxError: Unexpected reserved word` at `await import`, your shell is using **Node 12 or older**. Vite 6 needs **Node 18+**:

```bash
cd ~/repos/outdoor-planner
nvm use    # uses .nvmrc (Node 26)
node -v    # should show v18 or higher
npm run dev
```

Do not open `index.html` directly in the browser — use the dev server URL (`http://localhost:5173`).

Open the URL shown in the terminal (typically `http://localhost:5173`).

1. **Location page** (`/`) — search for a climb, trail, peak, or place (OpenBeta + OpenStreetMap), or expand **Enter GPS coordinates** for manual lat/lon.
2. **Plan page** (`/plan/:lat/:lon`) — e.g. `/plan/47.6062/-122.3321` loads all embedded resources for that location. Use **Change location** to go back.

## Build

```bash
npm run build
npm run preview
```

## Resources

| Section | Source | Coverage notes |
|---------|--------|----------------|
| Weather | [Windy](https://www.windy.com/) embed | Worldwide |
| Weather | [NOAA](https://forecast.weather.gov/) point forecast | US |
| Weather | [NWS Radar](https://radar.weather.gov/) (RIDGE2) | US; RIDGE2 `settings` URL centers the map; embeds in-app (no `X-Frame-Options` on response as of check) |
| Snow | [NWAC Avalanche Forecast](https://avalanche.org/) (via avalanche.org) | US; resolves to the local center zone link when possible (NWAC in WA/OR); **new tab** only (forecast sites block iframes) |
| Snow | [NRCS SNOTEL](https://nwcc-apps.sc.egov.usda.gov/imap/) snow depth | Western US |
| Snow | [USFS / NOAA snow depth](https://www.nohrsc.noaa.gov/) | Opens in new tab (blocks iframes); primary link is NOAA map at your coordinates |
| Air | [AirNow Interactive Map](https://gispub.epa.gov/airnow/) | US |
| Air | [AirNow Fire & Smoke](https://fire.airnow.gov/) | US; **`X-Frame-Options: DENY`** — new tab only; map camera uses hash `#zoom/lat/lon` (query `?lat=` / `?lng=` is not applied) |
| Air | [NIFC](https://data-nifc.opendata.arcgis.com/) current fire incidents (Open Data map) | US; embedded if the ArcGIS app allows framing (no restrictive `frame-ancestors` in CSP at check); use **Open in new tab** if the panel errors |
| Air | [Washington Air Quality Map](https://airqualitymap.ecology.wa.gov/) (WA Dept. of Ecology) | Washington; **new tab**; primary state map linked from [Washington Smoke Blog](https://wasmoke.blogspot.com/) (replaces former WSU/AirFire `maps.airfire.org/wsu`, which now loads AirNow Fire & Smoke) |
| Air | [AirFire BlueSky Daily Run Viewer](https://tools.airfire.org/websky/v2/) (WebSky) | USFS UW / AirFire modeled smoke forecasts & runs; **new tab**; coordinate centering not supported in URL |
| Route research | [Peakbagger](https://www.peakbagger.com/) nearest peak | Worldwide (radius search within 100 km) |

## Iframe limitations

Some government sites set `X-Frame-Options` or CSP headers that block embedding on other domains. If a panel shows **Blocked**, use **Open in new tab** from the overlay. During development:

- **Windy** must use `embed.windy.com` (not `www.windy.com`).
- **NWAC** is most useful in the Pacific Northwest.

## Tech

- Vite + React + TypeScript
- Leaflet / react-leaflet for location picking
- Location and active resource persisted in `localStorage`
