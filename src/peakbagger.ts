import {
  isPeakbaggerUrl,
  parseDecDegText,
} from "../lib/peakbaggerParse";

export interface PeakbaggerFetchResult {
  lat: number;
  lon: number;
}

export async function fetchCoordsFromPeakbagger(
  input: string,
): Promise<PeakbaggerFetchResult> {
  const trimmed = input.trim();

  const fromDecDeg = parseDecDegText(trimmed);
  if (fromDecDeg) return fromDecDeg;

  if (!isPeakbaggerUrl(trimmed)) {
    throw new Error(
      "Enter a Peakbagger peak URL, or paste coordinates like 46.20, -121.49 (Dec Deg).",
    );
  }

  const apiUrl = `/api/peakbagger?url=${encodeURIComponent(trimmed)}`;
  const res = await fetch(apiUrl);
  const body = (await res.json()) as { lat?: number; lon?: number; error?: string };

  if (!res.ok) {
    throw new Error(body.error ?? "Could not load coordinates from that page.");
  }

  if (typeof body.lat !== "number" || typeof body.lon !== "number") {
    throw new Error("No GPS coordinates found on that Peakbagger page.");
  }

  return { lat: body.lat, lon: body.lon };
}
