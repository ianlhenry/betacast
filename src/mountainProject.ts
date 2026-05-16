export {
  isMountainProjectUrl,
  parseCoordsFromMountainProjectHtml,
} from "../lib/mountainProjectParse";
import { isMountainProjectUrl } from "../lib/mountainProjectParse";

export interface MountainProjectFetchResult {
  lat: number;
  lon: number;
}

export async function fetchCoordsFromMountainProject(
  url: string,
): Promise<MountainProjectFetchResult> {
  const trimmed = url.trim();
  if (!isMountainProjectUrl(trimmed)) {
    throw new Error("Enter a valid Mountain Project URL (mountainproject.com).");
  }

  const apiUrl = `/api/mountain-project?url=${encodeURIComponent(trimmed)}`;
  const res = await fetch(apiUrl);
  const body = (await res.json()) as { lat?: number; lon?: number; error?: string };

  if (!res.ok) {
    throw new Error(body.error ?? "Could not load coordinates from that page.");
  }

  if (typeof body.lat !== "number" || typeof body.lon !== "number") {
    throw new Error("No GPS coordinates found on that Mountain Project page.");
  }

  return { lat: body.lat, lon: body.lon };
}
