import { searchPlacesNominatim } from "./nominatim";
import { searchClimbsOpenBeta } from "./openbeta";
import { searchTrailsOverpass } from "./overpass";
import type { LocationSearchResult } from "./types";

const MIN_QUERY_LENGTH = 2;
const MAX_RESULTS = 24;

export function normalizeSearchQuery(query: string): string {
  return query.trim().replace(/\s+/g, " ");
}

export function isSearchQueryValid(query: string): boolean {
  return normalizeSearchQuery(query).length >= MIN_QUERY_LENGTH;
}

function dedupeResults(results: LocationSearchResult[]): LocationSearchResult[] {
  const seen = new Set<string>();
  const out: LocationSearchResult[] = [];

  for (const result of results) {
    const key = `${result.name.toLowerCase()}|${result.lat.toFixed(4)}|${result.lon.toFixed(4)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(result);
    if (out.length >= MAX_RESULTS) break;
  }

  return out;
}

/** Run Nominatim, Overpass, and OpenBeta in parallel; partial failures are ignored. */
export async function searchLocations(
  query: string,
  fetchFn: typeof globalThis.fetch = globalThis.fetch.bind(globalThis),
): Promise<LocationSearchResult[]> {
  const normalized = normalizeSearchQuery(query);
  if (!isSearchQueryValid(normalized)) return [];

  const [places, trails, climbs] = await Promise.all([
    searchPlacesNominatim(normalized, fetchFn).catch(() => []),
    searchTrailsOverpass(normalized, fetchFn).catch(() => []),
    searchClimbsOpenBeta(normalized, fetchFn).catch(() => []),
  ]);

  return dedupeResults([...places, ...trails, ...climbs]);
}
