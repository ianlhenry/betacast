import { useEffect, useRef, useState } from "react";
import { getResourceEmbedUrl, type Resource } from "../resources";
import type { FrameStatus } from "./ResourceSidebar";

const LOAD_TIMEOUT_MS = 20_000;

interface ResourceFrameProps {
  resource: Resource;
  lat: number;
  lon: number;
  isActive: boolean;
  externalUrl: string;
  onStatusChange: (id: string, status: FrameStatus) => void;
}

export function ResourceFrame({
  resource,
  lat,
  lon,
  isActive,
  externalUrl,
  onStatusChange,
}: ResourceFrameProps) {
  const iframeUrl = resource.resolveUrl
    ? externalUrl
    : getResourceEmbedUrl(resource, lat, lon);

  const [status, setStatus] = useState<FrameStatus>("loading");
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateStatus = (next: FrameStatus) => {
    setStatus(next);
    onStatusChange(resource.id, next);
  };

  useEffect(() => {
    updateStatus("loading");
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setStatus((current) => {
        if (current === "loading") {
          onStatusChange(resource.id, "error");
          return "error";
        }
        return current;
      });
    }, LOAD_TIMEOUT_MS);
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iframeUrl]);

  const handleLoad = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    updateStatus("loaded");
  };

  const handleError = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    updateStatus("error");
  };

  const showErrorPanel = isActive && status === "error";

  return (
    <div
      className={`resource-frame${isActive ? " active" : ""}`}
      aria-hidden={!isActive}
    >
      {status === "loading" && isActive && (
        <div className="frame-overlay">
          <p>Loading {resource.label}…</p>
        </div>
      )}
      {showErrorPanel && (
        <div className="frame-overlay frame-error">
          <p>
            <strong>{resource.label}</strong> could not be embedded (the page
            may block iframes or failed to load).
          </p>
          <a
            href={externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary frame-open-tab-btn"
          >
            <span className="new-tab-icon" aria-hidden="true">
              ↗
            </span>
            Open in new tab
          </a>
        </div>
      )}
      <iframe
        title={resource.label}
        src={iframeUrl}
        className="resource-iframe"
        onLoad={handleLoad}
        onError={handleError}
        referrerPolicy="no-referrer-when-downgrade"
        allow="geolocation"
      />
    </div>
  );
}
