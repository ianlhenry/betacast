import { useEffect, useState } from "react";
import { RESOURCES, type Resource } from "./resources";
import type { ResourceUrlResolution } from "./peakbaggerNearby";

export type ResolvedResourceState =
  | { status: "loading" }
  | { status: "ok"; url: string; detail?: string }
  | { status: "error" };

export function useResolvedResourceUrls(
  lat: number,
  lon: number,
  enabled = true,
) {
  const [resolved, setResolved] = useState<Record<string, ResolvedResourceState>>(
    {},
  );

  useEffect(() => {
    if (!enabled) {
      setResolved({});
      return;
    }

    let cancelled = false;
    const withResolve = RESOURCES.filter((r) => r.resolveUrl);

    setResolved(
      Object.fromEntries(withResolve.map((r) => [r.id, { status: "loading" }])),
    );

    for (const resource of withResolve) {
      resource
        .resolveUrl!(lat, lon)
        .then((result: ResourceUrlResolution | null) => {
          if (cancelled) return;
          setResolved((prev) => ({
            ...prev,
            [resource.id]: result
              ? { status: "ok", url: result.url, detail: result.detail }
              : { status: "error" },
          }));
        })
        .catch(() => {
          if (cancelled) return;
          setResolved((prev) => ({
            ...prev,
            [resource.id]: { status: "error" },
          }));
        });
    }

    return () => {
      cancelled = true;
    };
  }, [lat, lon, enabled]);

  const getExternalUrl = (resource: Resource): string => {
    const state = resolved[resource.id];
    if (state?.status === "ok") return state.url;
    return resource.buildUrl(lat, lon);
  };

  const getDetail = (resource: Resource): string | undefined => {
    const state = resolved[resource.id];
    return state?.status === "ok" ? state.detail : undefined;
  };

  return { resolved, getExternalUrl, getDetail };
}
