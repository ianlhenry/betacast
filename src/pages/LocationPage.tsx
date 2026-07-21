import { useCallback, useState, type KeyboardEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  DEFAULT_LAT,
  DEFAULT_LON,
  formatCoord,
  parseGpsCoordinates,
} from "../geo";
import { AppLogo } from "../components/AppLogo";
import { planPath } from "../routes";
import { loadState, saveState } from "../storage";

interface LocationState {
  lat?: number;
  lon?: number;
  locationName?: string;
}

export function LocationPage() {
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const state = routerLocation.state as LocationState | null;
  const saved = loadState();

  const initialLat =
    typeof state?.lat === "number" ? state.lat : (saved.lat ?? DEFAULT_LAT);
  const initialLon =
    typeof state?.lon === "number" ? state.lon : (saved.lon ?? DEFAULT_LON);

  const [coordInput, setCoordInput] = useState(
    `${formatCoord(initialLat)}, ${formatCoord(initialLon)}`,
  );
  const [error, setError] = useState<string | null>(null);

  const continueToPlan = useCallback(
    (nextLat: number, nextLon: number) => {
      const { activeResourceId } = loadState();
      saveState({
        lat: nextLat,
        lon: nextLon,
        activeResourceId,
      });
      setError(null);
      navigate(planPath(nextLat, nextLon));
    },
    [navigate],
  );

  const handleSearch = () => {
    const parsed = parseGpsCoordinates(coordInput);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    continueToPlan(parsed.lat, parsed.lon);
  };

  const handleCoordKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  };

  return (
    <div className="app location-page">
      <div className="location-page-shell">
        <header className="location-page-header">
          <AppLogo className="app-logo--home" />
          <p className="location-page-subtitle">
            Enter GPS coordinates to load weather, snow, air quality, and trip
            planning resources for that spot.
          </p>
        </header>

        <main className="location-page-main">
          <section className="location-panel" aria-label="GPS coordinates">
            <label className="search-field location-gps-field">
              <span>GPS coordinates</span>
              <input
                type="text"
                value={coordInput}
                onChange={(e) => {
                  setCoordInput(e.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={handleCoordKeyDown}
                placeholder={'47.58775, -120.68150 or 47°40\'48"N 122°22\'03"W'}
                aria-label="GPS coordinates"
                autoComplete="off"
              />
            </label>
            <button
              type="button"
              className="btn btn-primary btn-search"
              onClick={handleSearch}
            >
              Search
            </button>
          </section>
        </main>

        <footer className="location-page-footer">
          {error && <p className="error-text location-page-error">{error}</p>}
        </footer>
      </div>
    </div>
  );
}
