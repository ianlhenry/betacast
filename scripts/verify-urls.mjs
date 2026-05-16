/** Quick sanity check for resource URL builders (no deps). */
const lat = 47.45;
const lon = -121.42;

function latLonToWebMercator(lat, lon) {
  const x = (lon * 20037508.34) / 180;
  const latRad = (lat * Math.PI) / 180;
  const y =
    (Math.log(Math.tan(Math.PI / 4 + latRad / 2)) * 20037508.34) / Math.PI;
  return { x, y };
}

function airNow(lat, lon) {
  const c = latLonToWebMercator(lat, lon);
  const p = 25000;
  const params = new URLSearchParams({
    monitors: "ozonepm",
    basemap: "topographic",
    contours: "none",
    xmin: String(c.x - p),
    xmax: String(c.x + p),
    ymin: String(c.y - p),
    ymax: String(c.y + p),
  });
  return `https://gispub.epa.gov/airnow/?${params}`;
}

const urls = {
  windy: `https://embed.windy.com/embed2.html?lat=${lat}&lon=${lon}&zoom=8`,
  noaa: `https://forecast.weather.gov/MapClick.php?lat=${lat}&lon=${lon}&unit=0&lg=english`,
  "noaa-hourly": `https://forecast.weather.gov/MapClick.php?lat=${lat}&lon=${lon}&unit=0&lg=english&FcstType=graphical`,
  "noaa-discussion": "(resolved via /api/noaa/points → forecast.weather.gov/product.php)",
  nwac: "(resolved via api.avalanche.org → center zone link; fallback https://avalanche.org/)",
  snotel: `https://nwcc-apps.sc.egov.usda.gov/imap/#...&lat=${lat}&lon=${lon}&zoom=9`,
  usfs: `https://www.nohrsc.noaa.gov/interactive/html/map.html?coord_x=${lon}&coord_y=${lat}&zoom=7&var=ssm_depth`,
  airnow: airNow(lat, lon),
};

for (const [name, url] of Object.entries(urls)) {
  console.log(`${name}: ${url.slice(0, 90)}${url.length > 90 ? "…" : ""}`);
}
