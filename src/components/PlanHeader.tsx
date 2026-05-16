import { Link } from "react-router-dom";
import { AppLogo } from "./AppLogo";
import { formatCoord } from "../geo";

interface PlanHeaderProps {
  lat: number;
  lon: number;
  locationName?: string;
}

function formatLocationSummary(
  lat: number,
  lon: number,
  locationName?: string,
): string {
  const coords = `${formatCoord(lat)}, ${formatCoord(lon)}`;
  return locationName ? `${locationName} (${coords})` : coords;
}

export function PlanHeader({ lat, lon, locationName }: PlanHeaderProps) {
  return (
    <header className="location-bar plan-header">
      <div className="plan-header-row">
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
