import { useCallback, useState, type KeyboardEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  DEFAULT_LAT,
  DEFAULT_LON,
  formatCoord,
  parseGpsCoordinates,
} from "../geo";
import {
  searchLocations,
  SOURCE_LABELS,
  type LocationSearchResult,
} from "../locationSearch";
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

  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<LocationSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [coordInput, setCoordInput] = useState(
    `${formatCoord(initialLat)}, ${formatCoord(initialLon)}`,
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const continueToPlan = useCallback(
    (nextLat: number, nextLon: number, locationName?: string) => {
      const { activeResourceId } = loadState();
      saveState({
        lat: nextLat,
        lon: nextLon,
        activeResourceId,
        ...(locationName ? { locationName } : {}),
      });
      setError(null);
      navigate(planPath(nextLat, nextLon), {
        state: locationName ? { locationName } : null,
      });
    },
    [navigate],
  );

  const handleSearch = async () => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setError("Enter at least 2 characters to search.");
      return;
    }

    setError(null);
    setLoading(true);
    setHasSearched(true);
    try {
      const nextResults = await searchLocations(q);
      setResults(nextResults);
      if (nextResults.length === 0) {
        setError("No matches found. Try a different name or enter coordinates below.");
      }
    } catch (err) {
      setResults([]);
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleManualGo = () => {
    const parsed = parseGpsCoordinates(coordInput);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    continueToPlan(parsed.lat, parsed.lon);
  };

  const handleSelectResult = (result: LocationSearchResult) => {
    continueToPlan(result.lat, result.lon, result.name);
  };

  const handleSearchKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") void handleSearch();
  };

  const handleCoordKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") handleManualGo();
  };

  const searchDisabled = loading || searchQuery.trim().length < 2;

  return (
    <div className="app location-page">
      <div className="location-page-shell">
        <header className="location-page-header">
          <AppLogo className="app-logo--home" />
          <p className="location-page-subtitle">
            Search for a climb, trail, peak, or place. We&apos;ll load weather,
            snow, air quality and trip planning resources for that spot.
          </p>
        </header>

        <main className="location-page-main">
          <section className="location-panel" aria-label="Location search">
            <label className="search-field">
              <span>Route or place</span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Mount Rainier, Wonderland Trail, Index Town Walls…"
                aria-label="Search for a route or place"
                autoComplete="off"
              />
            </label>
            <button
              type="button"
              className="btn btn-primary btn-search"
              onClick={() => void handleSearch()}
              disabled={searchDisabled}
            >
              {loading ? "Searching…" : "Search"}
            </button>

            {results.length > 0 && (
              <ul className="location-search-results" aria-label="Search results">
                {results.map((result) => (
                  <li key={result.id}>
                    <button
                      type="button"
                      className="location-search-result"
                      onClick={() => handleSelectResult(result)}
                    >
                      <span className="location-search-result-main">
                        <span className="location-search-result-name">
                          {result.name}
                        </span>
                        <span className="location-search-result-label">
                          {result.label}
                        </span>
                      </span>
                      <span className="location-search-source">
                        {SOURCE_LABELS[result.source]}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {hasSearched && !loading && results.length === 0 && !error && (
              <p className="location-panel-hint">No matches for that search.</p>
            )}
          </section>

          <section className="location-manual" aria-label="GPS coordinates">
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
              className="btn btn-primary"
              onClick={handleManualGo}
            >
              Use these coordinates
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
