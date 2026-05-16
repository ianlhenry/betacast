export const DEFAULT_LAT = 47.6062;
export const DEFAULT_LON = -122.3321;

export interface Coordinates {
  lat: number;
  lon: number;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateCoordinates(lat: number, lon: number): ValidationResult {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return { valid: false, error: "Latitude and longitude must be numbers." };
  }
  if (lat < -90 || lat > 90) {
    return { valid: false, error: "Latitude must be between -90 and 90." };
  }
  if (lon < -180 || lon > 180) {
    return { valid: false, error: "Longitude must be between -180 and 180." };
  }
  return { valid: true };
}

function latLonToWebMercator(lat: number, lon: number): { x: number; y: number } {
  const x = (lon * 20037508.34) / 180;
  const latRad = (lat * Math.PI) / 180;
  const y =
    (Math.log(Math.tan(Math.PI / 4 + latRad / 2)) * 20037508.34) / Math.PI;
  return { x, y };
}

/** AirNow Interactive Map bbox in Web Mercator (EPSG:3857). */
export function latLonToWebMercatorBbox(
  lat: number,
  lon: number,
  paddingKm = 25,
): { xmin: number; xmax: number; ymin: number; ymax: number } {
  const center = latLonToWebMercator(lat, lon);
  const paddingM = paddingKm * 1000;
  return {
    xmin: center.x - paddingM,
    xmax: center.x + paddingM,
    ymin: center.y - paddingM,
    ymax: center.y + paddingM,
  };
}

export function formatCoord(value: number, decimals = 5): string {
  return value.toFixed(decimals);
}

export type ParseCoordinatesResult =
  | { ok: true; lat: number; lon: number }
  | { ok: false; error: string };

const DEGREE_SYMBOLS = /[°º˚]/g;
const MINUTE_SYMBOLS = /['′]/g;
const SECOND_SYMBOLS = /["″]/g;

function normalizeCoordinateInput(raw: string): string {
  return raw
    .trim()
    .replace(/\u00a0/g, " ")
    .replace(DEGREE_SYMBOLS, "°")
    .replace(MINUTE_SYMBOLS, "'")
    .replace(SECOND_SYMBOLS, '"')
    .replace(/\bdeg(?:rees)?\b/gi, "°")
    .replace(/\bmin(?:utes)?\b/gi, "'")
    .replace(/\bsec(?:onds)?\b/gi, '"')
    .replace(/\s+/g, " ");
}

function applyHemisphere(value: number, hemisphere?: string): number {
  if (!hemisphere) return value;
  const h = hemisphere.toUpperCase();
  if (h === "S" || h === "W") return -Math.abs(value);
  if (h === "N" || h === "E") return Math.abs(value);
  return value;
}

function dmsToDecimal(
  degrees: number,
  minutes: number,
  seconds: number,
  hemisphere?: string,
): number {
  const magnitude = Math.abs(degrees) + minutes / 60 + seconds / 3600;
  const sign =
    degrees < 0 || hemisphere?.toUpperCase() === "S" || hemisphere?.toUpperCase() === "W"
      ? -1
      : 1;
  if (hemisphere) return applyHemisphere(magnitude, hemisphere);
  return sign * magnitude;
}

function parseDmsToken(token: string): number | null {
  const trimmed = token.trim();
  if (!trimmed) return null;

  const leadingHemi = trimmed.match(/^([NSWE])\s*/i)?.[1];
  const trailingHemi = trimmed.match(/\s*([NSWE])$/i)?.[1];
  const hemisphere = leadingHemi ?? trailingHemi;
  let body = trimmed;
  if (leadingHemi) body = body.slice(leadingHemi.length).trim();
  if (trailingHemi) body = body.slice(0, -trailingHemi.length).trim();

  const dmsMatch = body.match(
    /^(-?\d+(?:\.\d+)?)\s*°?\s*(?:(-?\d+(?:\.\d+)?)\s*'?\s*)?(?:(-?\d+(?:\.\d+)?)\s*"?)?$/,
  );
  if (dmsMatch) {
    const degrees = parseFloat(dmsMatch[1]);
    const minutes = dmsMatch[2] ? parseFloat(dmsMatch[2]) : 0;
    const seconds = dmsMatch[3] ? parseFloat(dmsMatch[3]) : 0;
    if ([degrees, minutes, seconds].some((n) => !Number.isFinite(n))) return null;
    return dmsToDecimal(degrees, minutes, seconds, hemisphere);
  }

  const decimalMatch = body.match(/^[-+]?\d+(?:\.\d+)?$/);
  if (decimalMatch) {
    const value = parseFloat(decimalMatch[0]);
    if (!Number.isFinite(value)) return null;
    return hemisphere ? applyHemisphere(value, hemisphere) : value;
  }

  return null;
}

function splitCoordinateTokens(normalized: string): string[] {
  if (normalized.includes(",")) {
    const parts = normalized.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length === 2) return parts;
  }

  const latPattern = /(?:[NS]\s*[\d°'".+\s-]+|[\d°'".+\s-]+\s*[NS])/i;
  const lonPattern = /(?:[EW]\s*[\d°'".+\s-]+|[\d°'".+\s-]+\s*[EW])/i;
  const latMatch = normalized.match(latPattern);
  const lonMatch = normalized.match(lonPattern);
  if (latMatch && lonMatch) {
    return [latMatch[0].trim(), lonMatch[0].trim()];
  }

  const numbers = normalized.match(/[-+]?\d+(?:\.\d+)?/g);
  if (numbers?.length === 2) {
    return numbers;
  }

  return [normalized];
}

function parseTokenPair(tokens: string[]): ParseCoordinatesResult | null {
  if (tokens.length !== 2) return null;

  const first = parseDmsToken(tokens[0]);
  const second = parseDmsToken(tokens[1]);
  if (first === null || second === null) return null;

  const firstHemi = tokens[0].match(/[NSWE]/i)?.[0]?.toUpperCase();
  const secondHemi = tokens[1].match(/[NSWE]/i)?.[0]?.toUpperCase();

  if (firstHemi === "N" || firstHemi === "S") {
    return { ok: true, lat: first, lon: second };
  }
  if (secondHemi === "N" || secondHemi === "S") {
    return { ok: true, lat: second, lon: first };
  }
  if (firstHemi === "E" || firstHemi === "W") {
    return { ok: true, lat: second, lon: first };
  }
  if (secondHemi === "E" || secondHemi === "W") {
    return { ok: true, lat: first, lon: second };
  }

  if (Math.abs(first) <= 90 && Math.abs(second) <= 180) {
    return { ok: true, lat: first, lon: second };
  }
  if (Math.abs(first) > 90 && Math.abs(second) <= 90) {
    return { ok: true, lat: second, lon: first };
  }

  return { ok: true, lat: first, lon: second };
}

/** Parse common GPS coordinate strings (decimal degrees, DMS, DDM). */
export function parseGpsCoordinates(raw: string): ParseCoordinatesResult {
  const normalized = normalizeCoordinateInput(raw);
  if (!normalized) {
    return { ok: false, error: "Enter GPS coordinates." };
  }

  const tokens = splitCoordinateTokens(normalized);
  const pair = parseTokenPair(tokens);
  if (pair) {
    const validation = validateCoordinates(pair.lat, pair.lon);
    if (!validation.valid) {
      return { ok: false, error: validation.error ?? "Invalid coordinates." };
    }
    return pair;
  }

  return {
    ok: false,
    error:
      'Could not parse coordinates. Try "47.58, -122.33" or 47°40\'48"N 122°22\'03"W.',
  };
}

export { milesToKm } from "../lib/units";
