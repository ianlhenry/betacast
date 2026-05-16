import type { LocationSearchResult } from "../lib/locationSearch/types";

export type { LocationSearchResult, LocationSearchSource } from "../lib/locationSearch/types";
export { SOURCE_LABELS } from "../lib/locationSearch/types";

export async function searchLocations(
  query: string,
): Promise<LocationSearchResult[]> {
  const q = query.trim();
  const res = await fetch(`/api/location-search?q=${encodeURIComponent(q)}`);
  const body = (await res.json()) as {
    results?: LocationSearchResult[];
    error?: string;
  };

  if (!res.ok) {
    throw new Error(body.error ?? "Search failed.");
  }

  return body.results ?? [];
}
