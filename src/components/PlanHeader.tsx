import { Link } from "react-router-dom";
import { AppLogo } from "./AppLogo";
import { formatCoord } from "../geo";

interface PlanHeaderProps {
  lat: number;
  lon: number;
  locationName?: string;
  sidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

function formatLocationSummary(
  lat: number,
  lon: number,
  locationName?: string,
): string {
  const coords = `${formatCoord(lat)}, ${formatCoord(lon)}`;
  return locationName ? `${locationName} (${coords})` : coords;
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg
      className="sidebar-toggle-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {open ? (
        <>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </>
      ) : (
        <>
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h16" />
        </>
      )}
    </svg>
  );
}

export function PlanHeader({
  lat,
  lon,
  locationName,
  sidebarOpen = false,
  onToggleSidebar,
}: PlanHeaderProps) {
  return (
    <header className="location-bar plan-header">
      <div className="plan-header-row">
        {onToggleSidebar && (
          <button
            type="button"
            className="sidebar-toggle"
            onClick={onToggleSidebar}
            aria-expanded={sidebarOpen}
            aria-controls="resource-sidebar-panel"
            aria-label={sidebarOpen ? "Close resources" : "Open resources"}
          >
            <MenuIcon open={sidebarOpen} />
          </button>
        )}
        <Link
          to="/"
          state={{ lat, lon, locationName }}
          className="plan-header-title-link"
        >
          <AppLogo variant="icon" className="app-logo--plan-header" />
          <span className="plan-header-brand-text" aria-hidden="true">
            <span className="plan-header-brand-beta">Beta</span>
            <span className="plan-header-brand-cast">Cast</span>
          </span>
        </Link>
        <p className="plan-header-location">
          {formatLocationSummary(lat, lon, locationName)}
        </p>
      </div>
    </header>
  );
}
