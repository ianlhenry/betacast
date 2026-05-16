import { formatCoord, validateCoordinates } from "./geo";

/** Plan page path with coordinates in the URL, e.g. /plan/47.6062/-122.3321 */
export function planPath(lat: number, lon: number): string {
  return `/plan/${formatCoord(lat)}/${formatCoord(lon)}`;
}

export function parsePlanParams(
  latStr: string | undefined,
  lonStr: string | undefined,
): { lat: number; lon: number } | null {
  if (latStr === undefined || lonStr === undefined) return null;
  const lat = parseFloat(latStr);
  const lon = parseFloat(lonStr);
  const result = validateCoordinates(lat, lon);
  if (!result.valid) return null;
  return { lat, lon };
}
