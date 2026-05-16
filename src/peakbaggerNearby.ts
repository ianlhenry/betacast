export interface ResourceUrlResolution {
  url: string;
  detail?: string;
}

function formatDistanceKm(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

export function buildPeakbaggerRadiusSearchUrl(lat: number, lon: number): string {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    tid: "R",
  });
  return `https://www.peakbagger.com/search.aspx?${params}`;
}

export async function fetchNearestPeak(
  lat: number,
  lon: number,
): Promise<ResourceUrlResolution | null> {
  const apiUrl = `/api/peakbagger/nearby?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lon))}`;
  const res = await fetch(apiUrl);
  const body = (await res.json()) as {
    url?: string;
    name?: string;
    distanceKm?: number;
    error?: string;
  };

  if (!res.ok || typeof body.url !== "string" || typeof body.name !== "string") {
    return null;
  }

  const distanceKm =
    typeof body.distanceKm === "number" && Number.isFinite(body.distanceKm)
      ? body.distanceKm
      : null;

  return {
    url: body.url,
    detail:
      distanceKm != null
        ? `${body.name} · ${formatDistanceKm(distanceKm)} away`
        : body.name,
  };
}
