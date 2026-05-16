import type { LocationSearchResult } from "./types";
import { WA_CENTER } from "./types";

const OPENBETA_URL = "https://climb-api.openbeta.io/geocode/v1/climbs";

function readCoord(
  record: Record<string, unknown>,
  ...keys: string[]
): number | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string") {
      const n = parseFloat(value);
      if (Number.isFinite(n)) return n;
    }
  }
  return null;
}

function coordsFromRecord(
  record: Record<string, unknown>,
): { lat: number; lon: number } | null {
  const metadata =
    record.metadata && typeof record.metadata === "object"
      ? (record.metadata as Record<string, unknown>)
      : null;

  const lat =
    readCoord(record, "lat", "latitude") ??
    (metadata ? readCoord(metadata, "lat", "latitude") : null);
  const lon =
    readCoord(record, "lng", "lon", "longitude") ??
    (metadata ? readCoord(metadata, "lng", "lon", "longitude") : null);

  if (lat == null || lon == null) return null;
  return { lat, lon };
}

function climbName(record: Record<string, unknown>): string | null {
  if (typeof record.name === "string" && record.name.trim()) {
    return record.name.trim();
  }
  if (typeof record.climbName === "string" && record.climbName.trim()) {
    return record.climbName.trim();
  }
  return null;
}

function climbAreaLabel(record: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const key of ["areaName", "crag", "parentName"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) parts.push(value.trim());
  }
  if (parts.length > 0) return parts.join(" · ");
  if (typeof record.type === "string") return record.type;
  return "Rock climb";
}

export function parseOpenBetaClimbs(body: unknown): LocationSearchResult[] {
  const items: unknown[] = Array.isArray(body)
    ? body
    : body &&
        typeof body === "object" &&
        "data" in body &&
        Array.isArray((body as { data: unknown }).data)
      ? (body as { data: unknown[] }).data
      : body &&
          typeof body === "object" &&
          "results" in body &&
          Array.isArray((body as { results: unknown }).results)
        ? (body as { results: unknown[] }).results
        : [];

  const results: LocationSearchResult[] = [];
  const seen = new Set<string>();

  for (const raw of items) {
    if (!raw || typeof raw !== "object") continue;
    const record = raw as Record<string, unknown>;
    const name = climbName(record);
    if (!name) continue;

    const coords = coordsFromRecord(record);
    if (!coords) continue;

    const id =
      typeof record.id === "string"
        ? `openbeta-${record.id}`
        : typeof record.uuid === "string"
          ? `openbeta-${record.uuid}`
          : `openbeta-${name}-${coords.lat}-${coords.lon}`;
    if (seen.has(id)) continue;
    seen.add(id);

    results.push({
      id,
      name,
      label: climbAreaLabel(record),
      lat: coords.lat,
      lon: coords.lon,
      source: "openbeta",
    });
  }

  return results;
}

export async function searchClimbsOpenBeta(
  query: string,
  fetchFn: typeof globalThis.fetch,
): Promise<LocationSearchResult[]> {
  const params = new URLSearchParams({
    name: query.trim(),
    limit: "12",
    latlng: `${WA_CENTER.lat},${WA_CENTER.lon}`,
    radius: "800",
  });

  const res = await fetchFn(`${OPENBETA_URL}?${params}`, {
    headers: {
      "User-Agent": "BetaCast/0.1 (climb search)",
      Accept: "application/json",
    },
  });

  if (!res.ok) return [];
  const body = await res.json();
  return parseOpenBetaClimbs(body);
}
