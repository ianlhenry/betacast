import type { Connect } from "vite";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import {
  isMountainProjectUrl,
  parseCoordsFromMountainProjectHtml,
} from "./lib/mountainProjectParse";
import { fetchPeakbaggerHtml } from "./lib/peakbaggerFetch";
import { isPeakbaggerUrl } from "./lib/peakbaggerParse";
import {
  parsePeakbaggerNearbyHtml,
  pickNearestPeak,
} from "./lib/peakbaggerNearbyParse";
import { parseCoordsFromPeakbaggerHtml } from "./lib/peakbaggerParse";
import {
  buildForecastDiscussionUrl,
  parseNoaaPointsOfficeId,
} from "./lib/noaaPoints";
import { milesToKm } from "./lib/units";
import { locationSearchApiMiddleware } from "./lib/locationSearchMiddleware";

const NOAA_API_HEADERS = {
  "User-Agent": "BetaCast/0.1 (forecast office lookup)",
  Accept: "application/geo+json",
};

const SCRAPE_HEADERS = {
  "User-Agent": "BetaCast/0.1 (location lookup)",
  Accept: "text/html",
};

function queryParam(query: string, key: string): string | null {
  const prefix = `${key}=`;
  for (const part of query.split("&")) {
    if (part.startsWith(prefix)) {
      return decodeURIComponent(part.slice(prefix.length));
    }
  }
  return null;
}

function mountainProjectApiMiddleware(): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const path = (req as { url?: string }).url ?? "";
    if (!path.startsWith("/api/mountain-project")) {
      next();
      return;
    }

    const query = path.includes("?") ? path.slice(path.indexOf("?") + 1) : "";
    const target = queryParam(query, "url")?.trim();

    if (!target || !isMountainProjectUrl(target)) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          error: "Enter a valid Mountain Project URL (mountainproject.com).",
        }),
      );
      return;
    }

    try {
      const mpRes = await (globalThis as typeof globalThis & {
        fetch: (url: string, init?: { headers?: Record<string, string> }) => Promise<{
          ok: boolean;
          status: number;
          text: () => Promise<string>;
        }>;
      }).fetch(target, { headers: SCRAPE_HEADERS });

      if (!mpRes.ok) {
        res.statusCode = mpRes.status;
        res.setHeader("Content-Type", "application/json");
        res.end(
          JSON.stringify({
            error: `Mountain Project returned ${mpRes.status}.`,
          }),
        );
        return;
      }

      const html = await mpRes.text();
      const coords = parseCoordsFromMountainProjectHtml(html);

      if (!coords) {
        res.statusCode = 404;
        res.setHeader("Content-Type", "application/json");
        res.end(
          JSON.stringify({
            error:
              "No GPS coordinates found on that page. Try a route or area URL.",
          }),
        );
        return;
      }

      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(coords));
    } catch {
      res.statusCode = 502;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          error: "Could not reach Mountain Project. Try again later.",
        }),
      );
    }
  };
}

function parseCoordParam(value: string | null): number | null {
  if (value == null || value.trim() === "") return null;
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : null;
}

function validLatLon(lat: number, lon: number): boolean {
  return lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
}

const PB_BLOCKED_ERROR =
  "Peakbagger blocked automated access. Try Coordinates mode, or paste the (Dec Deg) line from the peak page.";

function noaaPointsMiddleware(): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const path = (req as { url?: string }).url ?? "";
    if (!path.startsWith("/api/noaa/points")) {
      next();
      return;
    }

    const query = path.includes("?") ? path.slice(path.indexOf("?") + 1) : "";
    const lat = parseCoordParam(queryParam(query, "lat"));
    const lon = parseCoordParam(queryParam(query, "lon"));

    if (lat == null || lon == null || !validLatLon(lat, lon)) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          error: "Valid lat and lon query parameters are required.",
        }),
      );
      return;
    }

    try {
      const noaaRes = await (globalThis as typeof globalThis & {
        fetch: (url: string, init?: { headers?: Record<string, string> }) => Promise<{
          ok: boolean;
          status: number;
          json: () => Promise<unknown>;
        }>;
      }).fetch(
        `https://api.weather.gov/points/${lat},${lon}`,
        { headers: NOAA_API_HEADERS },
      );

      if (!noaaRes.ok) {
        res.statusCode = noaaRes.status === 404 ? 404 : 502;
        res.setHeader("Content-Type", "application/json");
        res.end(
          JSON.stringify({
            error: "NOAA has no forecast data for this location.",
          }),
        );
        return;
      }

      const body = await noaaRes.json();
      const officeId = parseNoaaPointsOfficeId(body);
      if (!officeId) {
        res.statusCode = 502;
        res.setHeader("Content-Type", "application/json");
        res.end(
          JSON.stringify({
            error: "Could not read forecast office from NOAA response.",
          }),
        );
        return;
      }

      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          officeId,
          url: buildForecastDiscussionUrl(officeId),
        }),
      );
    } catch {
      res.statusCode = 502;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          error: "Could not reach NOAA. Try again later.",
        }),
      );
    }
  };
}

function peakbaggerNearbyMiddleware(): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const path = (req as { url?: string }).url ?? "";
    if (!path.startsWith("/api/peakbagger/nearby")) {
      next();
      return;
    }

    const query = path.includes("?") ? path.slice(path.indexOf("?") + 1) : "";
    const lat = parseCoordParam(queryParam(query, "lat"));
    const lon = parseCoordParam(queryParam(query, "lon"));

    if (lat == null || lon == null || !validLatLon(lat, lon)) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          error: "Valid lat and lon query parameters are required.",
        }),
      );
      return;
    }

    const searchUrl = `https://www.peakbagger.com/search.aspx?lat=${lat}&lon=${lon}&tid=R`;

    try {
      const html = await fetchPeakbaggerHtml(searchUrl);
      const peaks = parsePeakbaggerNearbyHtml(html);
      const nearest = pickNearestPeak(peaks);

      if (!nearest) {
        res.statusCode = 404;
        res.setHeader("Content-Type", "application/json");
        res.end(
          JSON.stringify({
            error: "No peaks found within 100 km.",
          }),
        );
        return;
      }

      const distanceKm =
        nearest.distanceMi != null ? milesToKm(nearest.distanceMi) : 0;

      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          url: nearest.url,
          pid: nearest.pid,
          name: nearest.name,
          distanceKm,
        }),
      );
    } catch (err) {
      const message =
        err instanceof Error && err.message === "PEAKBAGGER_BLOCKED"
          ? PB_BLOCKED_ERROR
          : "Could not reach Peakbagger. Try again later.";
      res.statusCode =
        err instanceof Error && err.message === "PEAKBAGGER_BLOCKED" ? 403 : 502;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: message }));
    }
  };
}

function peakbaggerApiMiddleware(): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const path = (req as { url?: string }).url ?? "";
    if (!path.startsWith("/api/peakbagger")) {
      next();
      return;
    }

    if (path.startsWith("/api/peakbagger/nearby")) {
      next();
      return;
    }

    const query = path.includes("?") ? path.slice(path.indexOf("?") + 1) : "";
    const target = queryParam(query, "url")?.trim();

    if (!target || !isPeakbaggerUrl(target)) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          error: "Enter a valid Peakbagger URL (peakbagger.com).",
        }),
      );
      return;
    }

    try {
      const html = await fetchPeakbaggerHtml(target);
      const coords = parseCoordsFromPeakbaggerHtml(html);

      if (!coords) {
        res.statusCode = 404;
        res.setHeader("Content-Type", "application/json");
        res.end(
          JSON.stringify({
            error:
              "No GPS coordinates found on that page. Try a peak URL (peak.aspx?pid=…).",
          }),
        );
        return;
      }

      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(coords));
    } catch (err) {
      const blocked =
        err instanceof Error && err.message === "PEAKBAGGER_BLOCKED";
      const message = blocked
        ? PB_BLOCKED_ERROR
        : "Could not reach Peakbagger. Try again later.";
      res.statusCode = blocked ? 403 : 502;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: message }));
    }
  };
}

function externalUrlApiPlugin() {
  return {
    name: "external-url-api",
    configureServer(server: { middlewares: Connect.Server }) {
      server.middlewares.use(locationSearchApiMiddleware());
      server.middlewares.use(mountainProjectApiMiddleware());
      server.middlewares.use(noaaPointsMiddleware());
      server.middlewares.use(peakbaggerNearbyMiddleware());
      server.middlewares.use(peakbaggerApiMiddleware());
    },
    configurePreviewServer(server: { middlewares: Connect.Server }) {
      server.middlewares.use(locationSearchApiMiddleware());
      server.middlewares.use(mountainProjectApiMiddleware());
      server.middlewares.use(noaaPointsMiddleware());
      server.middlewares.use(peakbaggerNearbyMiddleware());
      server.middlewares.use(peakbaggerApiMiddleware());
    },
  };
}

export default defineConfig({
  plugins: [react(), externalUrlApiPlugin()],
});
