import type { LocationSearchResult, PnwViewbox } from "./types";
import { PNW_VIEWBOX } from "./types";

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

export function parseNominatimResults(body: unknown): LocationSearchResult[] {
  if (!Array.isArray(body)) return [];

  const results: LocationSearchResult[] = [];

  for (const raw of body) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    const lat = parseFloat(String(item.lat ?? ""));
    const lon = parseFloat(String(item.lon ?? ""));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

    const name =
      typeof item.name === "string" && item.name.trim()
        ? item.name.trim()
        : typeof item.display_name === "string"
          ? item.display_name.split(",")[0]?.trim() ?? ""
          : "";
    if (!name) continue;

    const osmType = String(item.osm_type ?? "place");
    const osmId = String(item.osm_id ?? `${lat},${lon}`);
    const displayName =
      typeof item.display_name === "string" ? item.display_name : name;

    results.push({
      id: `nominatim-${osmType}-${osmId}`,
      name,
      label: displayName,
      lat,
      lon,
      source: "nominatim",
    });
  }

  return results;
}

export async function searchPlacesNominatim(
  query: string,
  fetchFn: typeof globalThis.fetch,
  viewbox: PnwViewbox = PNW_VIEWBOX,
): Promise<LocationSearchResult[]> {
  const params = new URLSearchParams({
    q: query.trim(),
    format: "json",
    limit: "10",
    countrycodes: "us,ca",
    addressdetails: "0",
    viewbox: `${viewbox.west},${viewbox.north},${viewbox.east},${viewbox.south}`,
    bounded: "0",
  });

  const res = await fetchFn(`${NOMINATIM_URL}?${params}`, {
    headers: {
      "User-Agent": "BetaCast/0.1 (place search)",
      Accept: "application/json",
    },
  });

  if (!res.ok) return [];
  const body = await res.json();
  return parseNominatimResults(body);
}
