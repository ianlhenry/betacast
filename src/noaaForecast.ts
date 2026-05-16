import type { ResourceUrlResolution } from "./peakbaggerNearby";

export async function fetchForecastDiscussionUrl(
  lat: number,
  lon: number,
): Promise<ResourceUrlResolution | null> {
  const apiUrl = `/api/noaa/points?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lon))}`;
  const res = await fetch(apiUrl);
  const body = (await res.json()) as {
    officeId?: string;
    url?: string;
    error?: string;
  };

  if (!res.ok || typeof body.url !== "string" || typeof body.officeId !== "string") {
    return null;
  }

  return {
    url: body.url,
    detail: `${body.officeId} area forecast discussion`,
  };
}
