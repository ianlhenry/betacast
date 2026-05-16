export function buildForecastDiscussionUrl(officeId: string): string {
  const params = new URLSearchParams({
    site: officeId,
    issuedby: officeId,
    product: "AFD",
    format: "CI",
    version: "1",
    glossary: "1",
  });
  return `https://forecast.weather.gov/product.php?${params}`;
}

export function parseNoaaPointsOfficeId(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const properties = (body as { properties?: unknown }).properties;
  if (!properties || typeof properties !== "object") return null;
  const cwa = (properties as { cwa?: unknown }).cwa;
  if (typeof cwa !== "string" || !/^[A-Z]{3}$/.test(cwa)) return null;
  return cwa;
}
