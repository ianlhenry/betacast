import type { LocationSearchResult, PnwViewbox } from "./types";
import { PNW_VIEWBOX } from "./types";

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";

export function escapeOverpassRegex(value: string): string {
  return value.replace(/[\\.*+?^${}()|[\]]/g, "\\$&");
}

export function buildTrailSearchQuery(
  query: string,
  bbox: PnwViewbox = PNW_VIEWBOX,
): string {
  const pattern = escapeOverpassRegex(query.trim());
  const { south, west, north, east } = bbox;
  return `[out:json][timeout:25];
(
  relation["route"~"hiking|foot|walking|bicycle"]["name"~"${pattern}",i](${south},${west},${north},${east});
  relation["route"~"hiking|foot|walking"]["ref"~"${pattern}",i](${south},${west},${north},${east});
);
out center 12;`;
}

function relationCenter(
  element: Record<string, unknown>,
): { lat: number; lon: number } | null {
  const center = element.center;
  if (
    center &&
    typeof center === "object" &&
    "lat" in center &&
    "lon" in center
  ) {
    const lat = Number((center as { lat: unknown }).lat);
    const lon = Number((center as { lon: unknown }).lon);
    if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon };
  }
  const lat = Number(element.lat);
  const lon = Number(element.lon);
  if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon };
  return null;
}

export function parseOverpassTrailResults(
  body: unknown,
): LocationSearchResult[] {
  if (!body || typeof body !== "object" || !("elements" in body)) return [];
  const elements = (body as { elements: unknown }).elements;
  if (!Array.isArray(elements)) return [];

  const results: LocationSearchResult[] = [];
  const seen = new Set<string>();

  for (const raw of elements) {
    if (!raw || typeof raw !== "object") continue;
    const element = raw as Record<string, unknown>;
    if (element.type !== "relation") continue;

    const tags =
      element.tags && typeof element.tags === "object"
        ? (element.tags as Record<string, string>)
        : {};
    const name = tags.name ?? tags.ref;
    if (!name) continue;

    const coords = relationCenter(element);
    if (!coords) continue;

    const id = `overpass-${String(element.id ?? name)}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const routeType = tags.route ?? "trail";
    const network = tags.network ? ` · ${tags.network}` : "";
    results.push({
      id,
      name,
      label: `${routeType} route${network}`,
      lat: coords.lat,
      lon: coords.lon,
      source: "overpass",
    });
  }

  return results;
}

export async function searchTrailsOverpass(
  query: string,
  fetchFn: typeof globalThis.fetch,
  bbox: PnwViewbox = PNW_VIEWBOX,
): Promise<LocationSearchResult[]> {
  const overpassQuery = buildTrailSearchQuery(query, bbox);
  const res = await fetchFn(OVERPASS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "BetaCast/0.1 (trail search)",
    },
    body: `data=${encodeURIComponent(overpassQuery)}`,
  });

  if (!res.ok) return [];
  const body = await res.json();
  return parseOverpassTrailResults(body);
}
