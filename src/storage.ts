import { DEFAULT_LAT, DEFAULT_LON, type Coordinates } from "./geo";
import { DEFAULT_RESOURCE_ID, normalizeResourceId } from "./resources";

const STORAGE_KEY = "betacast-state";
const LEGACY_STORAGE_KEY = "outdoor-planner-state";

export interface PersistedState {
  lat: number;
  lon: number;
  activeResourceId: string;
  locationName?: string;
}

function readRawState(): string | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) return raw;

  const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
  if (!legacy) return null;

  localStorage.setItem(STORAGE_KEY, legacy);
  localStorage.removeItem(LEGACY_STORAGE_KEY);
  return legacy;
}

export function loadState(): PersistedState {
  try {
    const raw = readRawState();
    if (!raw) {
      return {
        lat: DEFAULT_LAT,
        lon: DEFAULT_LON,
        activeResourceId: DEFAULT_RESOURCE_ID,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      lat: typeof parsed.lat === "number" ? parsed.lat : DEFAULT_LAT,
      lon: typeof parsed.lon === "number" ? parsed.lon : DEFAULT_LON,
      activeResourceId:
        typeof parsed.activeResourceId === "string"
          ? normalizeResourceId(parsed.activeResourceId)
          : DEFAULT_RESOURCE_ID,
      locationName:
        typeof parsed.locationName === "string" ? parsed.locationName : undefined,
    };
  } catch {
    return {
      lat: DEFAULT_LAT,
      lon: DEFAULT_LON,
      activeResourceId: DEFAULT_RESOURCE_ID,
    };
  }
}

export function saveState(state: PersistedState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function coordsFromState(state: PersistedState): Coordinates {
  return { lat: state.lat, lon: state.lon };
}
