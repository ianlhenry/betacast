import { useEffect, useState } from "react";
import { Navigate, useLocation, useParams } from "react-router-dom";
import { PlanHeader } from "../components/PlanHeader";
import { ResourceFrame } from "../components/ResourceFrame";
import {
  ResourceSidebar,
  type FrameStatus,
} from "../components/ResourceSidebar";
import {
  firstEmbeddableResourceId,
  isResourceEmbeddable,
  normalizeResourceId,
  RESOURCES,
} from "../resources";
import { parsePlanParams } from "../routes";
import { loadState, saveState } from "../storage";
import { useResolvedResourceUrls } from "../useResolvedResourceUrls";

const EMBEDDABLE_RESOURCES = RESOURCES.filter(isResourceEmbeddable);

function resolveActiveResourceId(savedId: string | undefined): string {
  const saved = RESOURCES.find(
    (r) => r.id === normalizeResourceId(savedId ?? ""),
  );
  if (saved && isResourceEmbeddable(saved)) return saved.id;
  return firstEmbeddableResourceId();
}

interface PlanLocationState {
  locationName?: string;
}

function resolveLocationName(
  coords: { lat: number; lon: number },
  saved: ReturnType<typeof loadState>,
  routerName?: string,
): string | undefined {
  if (routerName) return routerName;
  if (
    saved.locationName &&
    saved.lat === coords.lat &&
    saved.lon === coords.lon
  ) {
    return saved.locationName;
  }
  return undefined;
}

export function PlanPage() {
  const { lat: latParam, lon: lonParam } = useParams<{
    lat: string;
    lon: string;
  }>();
  const routerState = useLocation().state as PlanLocationState | null;
  const coords = parsePlanParams(latParam, lonParam);

  const saved = loadState();
  const locationName = coords
    ? resolveLocationName(coords, saved, routerState?.locationName)
    : undefined;
  const [activeResourceId, setActiveResourceId] = useState(() =>
    resolveActiveResourceId(saved.activeResourceId),
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [frameStatuses, setFrameStatuses] = useState<
    Record<string, FrameStatus>
  >(() =>
    Object.fromEntries(
      EMBEDDABLE_RESOURCES.map((r) => [r.id, "loading" as FrameStatus]),
    ),
  );

  const handleSelectResource = (id: string) => {
    setActiveResourceId(id);
    setSidebarOpen(false);
  };

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  useEffect(() => {
    if (!coords) return;
    saveState({
      lat: coords.lat,
      lon: coords.lon,
      activeResourceId,
      ...(locationName ? { locationName } : {}),
    });
  }, [coords, activeResourceId, locationName]);

  useEffect(() => {
    if (!coords) return;
    setFrameStatuses(
      Object.fromEntries(
        EMBEDDABLE_RESOURCES.map((r) => [r.id, "loading" as FrameStatus]),
      ),
    );
  }, [coords?.lat, coords?.lon]);

  const handleFrameStatusChange = (id: string, status: FrameStatus) => {
    setFrameStatuses((prev) => ({ ...prev, [id]: status }));
  };

  const { getExternalUrl, resolved } = useResolvedResourceUrls(
    coords?.lat ?? 0,
    coords?.lon ?? 0,
    !!coords,
  );

  if (!coords) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="app">
      <PlanHeader
        lat={coords.lat}
        lon={coords.lon}
        locationName={locationName}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((open) => !open)}
      />
      <div className="app-body">
        {sidebarOpen && (
          <button
            type="button"
            className="sidebar-backdrop"
            aria-label="Close resources"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <aside
          id="resource-sidebar-panel"
          className={`left-panel${sidebarOpen ? " is-open" : ""}`}
        >
          <ResourceSidebar
            activeId={activeResourceId}
            frameStatuses={frameStatuses}
            onSelect={handleSelectResource}
            getExternalUrl={getExternalUrl}
            resolvedUrls={resolved}
          />
        </aside>
        <main className="main-panel">
          {EMBEDDABLE_RESOURCES.map((resource) => (
            <ResourceFrame
              key={`${resource.id}-${coords.lat}-${coords.lon}`}
              resource={resource}
              lat={coords.lat}
              lon={coords.lon}
              isActive={activeResourceId === resource.id}
              externalUrl={getExternalUrl(resource)}
              onStatusChange={handleFrameStatusChange}
            />
          ))}
        </main>
      </div>
    </div>
  );
}
