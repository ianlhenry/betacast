const MP_URL_PATTERN = /^https?:\/\/(www\.)?mountainproject\.com\//i;

export function isMountainProjectUrl(url: string): boolean {
  return MP_URL_PATTERN.test(url.trim());
}

/** Extract lat/lon from Mountain Project HTML (route or area pages). */
export function parseCoordsFromMountainProjectHtml(
  html: string,
): { lat: number; lon: number } | null {
  const latMatch = html.match(/"latitude":\s*"([-\d.]+)"/);
  const lonMatch = html.match(/"longitude":\s*"([-\d.]+)"/);
  if (latMatch && lonMatch) {
    const lat = parseFloat(latMatch[1]);
    const lon = parseFloat(lonMatch[1]);
    if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon };
  }

  const onxMatch = html.match(/#(\d+)\/([-\d.]+)\/([-\d.]+)\//);
  if (onxMatch) {
    const lat = parseFloat(onxMatch[2]);
    const lon = parseFloat(onxMatch[3]);
    if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon };
  }

  const mapboxMatch = html.match(/static\/([-\d.]+),([-\d.]+),/);
  if (mapboxMatch) {
    const lon = parseFloat(mapboxMatch[1]);
    const lat = parseFloat(mapboxMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon };
  }

  return null;
}
