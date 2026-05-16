const PB_URL_PATTERN = /^https?:\/\/(www\.)?peakbagger\.com\//i;

export function isPeakbaggerUrl(url: string): boolean {
  return PB_URL_PATTERN.test(url.trim());
}

/** Peak ID from peak.aspx?pid=… (negative IDs exist for sub-peaks). */
export function extractPeakbaggerPeakId(url: string): string | null {
  const match = url.trim().match(/peak\.aspx\?[^#]*\bpid=(-?\d+)/i);
  return match ? match[1] : null;
}

function validCoords(lat: number, lon: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

/** Lat/lon from pasted text like "46.20, -121.49 (Dec Deg)". */
export function parseDecDegText(
  text: string,
): { lat: number; lon: number } | null {
  const decDeg = text.trim().match(/([\d.-]+),\s*([\d.-]+)\s*\(Dec Deg\)/i);
  if (!decDeg) return null;
  const lat = parseFloat(decDeg[1]);
  const lon = parseFloat(decDeg[2]);
  if (validCoords(lat, lon)) return { lat, lon };
  return null;
}

/** Extract lat/lon from Peakbagger HTML (peak pages). */
export function parseCoordsFromPeakbaggerHtml(
  html: string,
): { lat: number; lon: number } | null {
  const fromText = parseDecDegText(html);
  if (fromText) return fromText;

  const decDeg = html.match(/([\d.-]+),\s*([\d.-]+)\s*\(Dec Deg\)/);
  if (decDeg) {
    const lat = parseFloat(decDeg[1]);
    const lon = parseFloat(decDeg[2]);
    if (validCoords(lat, lon)) return { lat, lon };
  }

  const bigMap = html.match(/BigMap\.aspx\?[^"']*?cy=([-\d.]+)[^"']*?cx=([-\d.]+)/);
  if (bigMap) {
    const lat = parseFloat(bigMap[1]);
    const lon = parseFloat(bigMap[2]);
    if (validCoords(lat, lon)) return { lat, lon };
  }

  const mapClick = html.match(/MapClick\.php\?lon=([-\d.]+)&lat=([-\d.]+)/);
  if (mapClick) {
    const lon = parseFloat(mapClick[1]);
    const lat = parseFloat(mapClick[2]);
    if (validCoords(lat, lon)) return { lat, lon };
  }

  const googleMaps = html.match(/maps\.google\.com\/maps\?ll=([-\d.]+),([-\d.]+)/);
  if (googleMaps) {
    const lat = parseFloat(googleMaps[1]);
    const lon = parseFloat(googleMaps[2]);
    if (validCoords(lat, lon)) return { lat, lon };
  }

  const peakfinder = html.match(/peakfinder\.org\/\?lat=([-\d.]+)&lng=([-\d.]+)/);
  if (peakfinder) {
    const lat = parseFloat(peakfinder[1]);
    const lon = parseFloat(peakfinder[2]);
    if (validCoords(lat, lon)) return { lat, lon };
  }

  return null;
}
