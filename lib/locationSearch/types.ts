export type LocationSearchSource = "nominatim" | "overpass" | "openbeta";

export interface LocationSearchResult {
  id: string;
  name: string;
  label: string;
  lat: number;
  lon: number;
  source: LocationSearchSource;
}

export interface PnwViewbox {
  west: number;
  south: number;
  east: number;
  north: number;
}

/** Pacific Northwest bias (WA, OR, BC, ID panhandle). */
export const PNW_VIEWBOX: PnwViewbox = {
  west: -125.0,
  south: 45.5,
  east: -116.9,
  north: 49.1,
};

/** Center of Washington for OpenBeta proximity bias. */
export const WA_CENTER = { lat: 47.75, lon: -120.5 };

export const SOURCE_LABELS: Record<LocationSearchSource, string> = {
  nominatim: "Place",
  overpass: "Trail",
  openbeta: "Climb",
};
