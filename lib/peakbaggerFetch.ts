import { parseCoordsFromPeakbaggerHtml } from "./peakbaggerParse";

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml",
  "Accept-Language": "en-US,en;q=0.9",
  Referer: "https://www.peakbagger.com/",
};

type FetchFn = (
  url: string,
  init?: { headers?: Record<string, string> },
) => Promise<{ ok: boolean; status: number; text: () => Promise<string> }>;

export function isPeakbaggerBlocked(status: number, html: string): boolean {
  if (status === 403 || status === 503) return true;
  return (
    html.includes("Just a moment...") ||
    html.includes("cf-chl") ||
    html.includes("Enable JavaScript and cookies")
  );
}

export function waybackUrl(targetUrl: string): string {
  return `https://web.archive.org/web/2/${targetUrl}`;
}

/** Fetch Peakbagger HTML: direct first, then Internet Archive if Cloudflare blocks. */
export async function fetchPeakbaggerHtml(
  targetUrl: string,
  fetchImpl: FetchFn = globalThis.fetch.bind(globalThis),
): Promise<string> {
  const direct = await fetchImpl(targetUrl, { headers: BROWSER_HEADERS });
  const directHtml = await direct.text();
  if (direct.ok && !isPeakbaggerBlocked(direct.status, directHtml)) {
    return directHtml;
  }

  const archived = await fetchImpl(waybackUrl(targetUrl), {
    headers: { Accept: "text/html", "User-Agent": BROWSER_HEADERS["User-Agent"] },
  });
  const archiveHtml = await archived.text();
  if (archived.ok && !isPeakbaggerBlocked(archived.status, archiveHtml)) {
    return archiveHtml;
  }

  throw new Error("PEAKBAGGER_BLOCKED");
}

export async function fetchPeakbaggerCoords(
  targetUrl: string,
  fetchImpl?: FetchFn,
): Promise<{ lat: number; lon: number }> {
  const html = await fetchPeakbaggerHtml(targetUrl, fetchImpl);
  const coords = parseCoordsFromPeakbaggerHtml(html);
  if (!coords) {
    throw new Error("NO_COORDS");
  }
  return coords;
}
