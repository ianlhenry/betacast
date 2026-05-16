import type { Connect } from "vite";
import { isSearchQueryValid, searchLocations } from "./locationSearch/search";

function queryParam(query: string, key: string): string | null {
  const prefix = `${key}=`;
  for (const part of query.split("&")) {
    if (part.startsWith(prefix)) {
      return decodeURIComponent(part.slice(prefix.length));
    }
  }
  return null;
}

export function locationSearchApiMiddleware(): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const path = (req as { url?: string }).url ?? "";
    if (!path.startsWith("/api/location-search")) {
      next();
      return;
    }

    const queryString = path.includes("?") ? path.slice(path.indexOf("?") + 1) : "";
    const q = queryParam(queryString, "q")?.trim() ?? "";

    if (!isSearchQueryValid(q)) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          error: "Enter at least 2 characters to search.",
        }),
      );
      return;
    }

    try {
      const results = await searchLocations(q);
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ results }));
    } catch {
      res.statusCode = 502;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          error: "Search is temporarily unavailable. Try again or enter coordinates.",
        }),
      );
    }
  };
}
