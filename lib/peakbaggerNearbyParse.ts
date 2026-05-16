export interface NearbyPeak {
  pid: string;
  name: string;
  url: string;
  distanceMi: number | null;
}

/** Parse radius-search results from Peakbagger search.aspx HTML. */
export function parsePeakbaggerNearbyHtml(html: string): NearbyPeak[] {
  const peaks: NearbyPeak[] = [];
  const seen = new Set<string>();

  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let rowMatch: RegExpExecArray | null;
  while ((rowMatch = rowRe.exec(html)) !== null) {
    const row = rowMatch[1];
    const linkMatch = row.match(
      /href=["'](?:https?:\/\/[^"']*)?peak\.aspx\?pid=(-?\d+)[^"']*["'][^>]*>([^<]+)<\/a>/i,
    );
    if (!linkMatch) continue;

    const pid = linkMatch[1];
    if (seen.has(pid)) continue;
    seen.add(pid);

    const name = linkMatch[2].replace(/&nbsp;/g, " ").trim();
    const distMatch = row.match(/([\d.]+)\s*(?:mi|Mi)\b/);
    const distanceMi =
      distMatch && Number.isFinite(parseFloat(distMatch[1]))
        ? parseFloat(distMatch[1])
        : null;

    peaks.push({
      pid,
      name,
      url: `https://www.peakbagger.com/peak.aspx?pid=${pid}`,
      distanceMi,
    });
  }

  return peaks;
}

/** Pick the nearest peak; prefers Dist-Mi column, else first result (already sorted by PB). */
export function pickNearestPeak(peaks: NearbyPeak[]): NearbyPeak | null {
  if (peaks.length === 0) return null;

  const withDist = peaks.filter(
    (p) => p.distanceMi != null && Number.isFinite(p.distanceMi),
  );
  if (withDist.length > 0) {
    return withDist.reduce((best, p) =>
      p.distanceMi! < best.distanceMi! ? p : best,
    );
  }

  return peaks[0];
}
