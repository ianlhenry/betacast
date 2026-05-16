import type { ResourceUrlResolution } from "./peakbaggerNearby";

const MAP_LAYER_URL =
  "https://api.avalanche.org/v2/public/products/map-layer";
const FALLBACK_URL = "https://avalanche.org/";

function pointInRing(lon: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    if (
      (yi > lat) !== (yj > lat) &&
      lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
    ) {
      inside = !inside;
    }
  }
  return inside;
}

function pointInPolygonCoords(lon: number, lat: number, rings: number[][][]): boolean {
  if (rings.length === 0) return false;
  if (!pointInRing(lon, lat, rings[0])) return false;
  for (let i = 1; i < rings.length; i++) {
    if (pointInRing(lon, lat, rings[i])) return false;
  }
  return true;
}

function pointInGeometry(lon: number, lat: number, geometry: unknown): boolean {
  if (!geometry || typeof geometry !== "object") return false;
  const g = geometry as { type?: string; coordinates?: unknown };
  if (g.type === "Polygon" && Array.isArray(g.coordinates)) {
    return pointInPolygonCoords(lon, lat, g.coordinates as number[][][]);
  }
  if (g.type === "MultiPolygon" && Array.isArray(g.coordinates)) {
    for (const polygonCoords of g.coordinates as number[][][][]) {
      if (pointInPolygonCoords(lon, lat, polygonCoords)) return true;
    }
  }
  return false;
}

interface MapLayerFeature {
  type?: string;
  properties?: {
    name?: string;
    center?: string;
    link?: string;
  };
  geometry?: unknown;
}

/** Avalanche.org zone forecast for (lat, lon), or the national map if outside polygons or on fetch failure. */
export async function resolveAvalancheForecastUrl(
  lat: number,
  lon: number,
): Promise<ResourceUrlResolution> {
  let res: Response;
  try {
    res = await fetch(MAP_LAYER_URL);
  } catch {
    return {
      url: FALLBACK_URL,
      detail: "National danger map (forecast zones unavailable)",
    };
  }

  if (!res.ok) {
    return {
      url: FALLBACK_URL,
      detail: "National danger map (could not load zones)",
    };
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    return {
      url: FALLBACK_URL,
      detail: "National danger map (invalid zone data)",
    };
  }

  if (
    !data ||
    typeof data !== "object" ||
    !("features" in data) ||
    !Array.isArray((data as { features: unknown }).features)
  ) {
    return {
      url: FALLBACK_URL,
      detail: "National danger map (invalid zone data)",
    };
  }

  const features = (data as { features: MapLayerFeature[] }).features;

  for (const feature of features) {
    if (!feature.geometry || !feature.properties?.link) continue;
    if (pointInGeometry(lon, lat, feature.geometry)) {
      const name = feature.properties.name ?? "Forecast zone";
      const center = feature.properties.center;
      return {
        url: feature.properties.link,
        detail: center ? `${name} · ${center}` : name,
      };
    }
  }

  return {
    url: FALLBACK_URL,
    detail: "National danger map (no polygon here)",
  };
}
