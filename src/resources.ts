import { resolveAvalancheForecastUrl } from "./avalancheForecast";
import { latLonToWebMercatorBbox } from "./geo";
import { buildNwsRadarUrl } from "./nwsRadar";
import { fetchForecastDiscussionUrl } from "./noaaForecast";
import {
  buildPeakbaggerRadiusSearchUrl,
  fetchNearestPeak,
  type ResourceUrlResolution,
} from "./peakbaggerNearby";

export type ResourceSection = "weather" | "snow" | "air" | "routeResearch";

export interface Resource {
  id: string;
  label: string;
  /** One-sentence summary for sidebar hover tooltips. */
  description: string;
  section: ResourceSection;
  /** If false, the site blocks iframes — opens from the sidebar in a new tab. */
  embeddable?: boolean;
  /** URL for sidebar links that open in a new tab. */
  buildUrl: (lat: number, lon: number) => string;
  /** Iframe src when different from buildUrl. */
  buildEmbedUrl?: (lat: number, lon: number) => string;
  /** Resolve a canonical URL async (e.g. nearest peak page). */
  resolveUrl?: (
    lat: number,
    lon: number,
  ) => Promise<ResourceUrlResolution | null>;
}

const SNOTEL_SNOW_DEPTH_BASE =
  "https://nwcc-apps.sc.egov.usda.gov/imap/#version=169&elements=&networks=!&states=!&counties=!&hucs=&minElevation=&maxElevation=&elementSelectType=any&activeOnly=true&activeForecastPointsOnly=false&hucLabels=false&hucIdLabels=false&hucParameterLabels=true&stationLabels=&overlays=&hucOverlays=2&basinOpacity=75&basinNoDataOpacity=25&basemapOpacity=100&maskOpacity=0&mode=data&openSections=dataElement,parameter,date,basin,options,elements,location,networks&controlsOpen=true&popup=&popupMulti=&popupBasin=&base=esriNgwm&displayType=station&basinType=6&dataElement=SNWD&depth=-2&parameter=OBS&frequency=DAILY&duration=I&customDuration=&dayPart=E&monthPart=E&forecastPubDay=1&forecastExceedance=50&useMixedPast=true&seqColor=1&divColor=7&scaleType=D&scaleMin=&scaleMax=&referencePeriodType=POR&referenceBegin=1991&referenceEnd=2020&minimumYears=20&hucAssociations=true&relativeDate=-1";

export const SECTION_LABELS: Record<ResourceSection, string> = {
  weather: "Weather",
  snow: "Snow",
  air: "Air Quality",
  routeResearch: "Route Research",
};

function buildNoaaMapClickUrl(
  lat: number,
  lon: number,
  fcstType?: string,
): string {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    unit: "0",
    lg: "english",
  });
  if (fcstType) params.set("FcstType", fcstType);
  return `https://forecast.weather.gov/MapClick.php?${params}`;
}

/** NOAA NOHRSC interactive snow depth — centers via coord_x/coord_y and zoom (not center_x/y). */
function buildNohrscSnowDepthEmbedUrl(lat: number, lon: number): string {
  const params = new URLSearchParams({
    mode: "pan",
    coord_x: String(lon),
    coord_y: String(lat),
    // Zoom slider 0–9; ~7 is a regional view at the coordinates.
    zoom: "7",
    var: "ssm_depth",
    snap: "1",
    js: "1",
    metric: "0",
    type: "0",
    bgvar: "dem",
    ql: "station",
    lbl: "m",
  });
  return `https://www.nohrsc.noaa.gov/interactive/html/map.html?${params}`;
}

/** Copernicus Data Space satellite imagery browser centered on coordinates. */
function buildCopernicusBrowserUrl(lat: number, lon: number): string {
  const params = new URLSearchParams({
    zoom: "18",
    lat: String(lat),
    lng: String(lon),
  });
  return `https://browser.dataspace.copernicus.eu/?${params}`;
}

/** CalTopo blank map centered on coordinates (hash state per CalTopo share URLs). */
function buildCaltopoMapUrl(lat: number, lon: number): string {
  const z = 13;
  return `https://caltopo.com/map.html#ll=${lat},${lon}&z=${z}`;
}

function buildGaiaGpsMapUrl(lat: number, lon: number): string {
  const zoom = 13;
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    zoom: String(zoom),
  });
  return `https://www.gaiagps.com/map/?${params}`;
}

function buildWindyEmbedUrl(lat: number, lon: number): string {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    zoom: "8",
    level: "surface",
    overlay: "wind",
    type: "map",
    location: "coordinates",
    detail: "true",
    detailLat: String(lat),
    detailLon: String(lon),
    calendar: "now",
    metricWind: "default",
    metricTemp: "default",
    menu: "",
    message: "",
    marker: "",
  });
  return `https://embed.windy.com/embed2.html?${params}`;
}

/** Full-site Windy map (copy / open in new tab); iframe uses {@link buildWindyEmbedUrl}. */
function buildWindyMapUrl(lat: number, lon: number): string {
  const zoom = 8;
  return `https://www.windy.com/?wind,surface,${lat},${lon},${zoom}`;
}

export const RESOURCES: Resource[] = [
  {
    id: "windy",
    label: "Windy",
    description:
      "Interactive wind, weather, and wave maps centered on your location.",
    section: "weather",
    buildUrl(lat, lon) {
      return buildWindyMapUrl(lat, lon);
    },
    buildEmbedUrl(lat, lon) {
      return buildWindyEmbedUrl(lat, lon);
    },
  },
  {
    id: "noaa",
    label: "NOAA 7-Day Forecast",
    description: "NWS point forecast with a 7-day outlook for your coordinates.",
    section: "weather",
    buildUrl(lat, lon) {
      return buildNoaaMapClickUrl(lat, lon);
    },
  },
  {
    id: "noaa-hourly",
    label: "NOAA Hourly Forecast",
    description:
      "Hourly temperature, precipitation, and wind graph for your location.",
    section: "weather",
    buildUrl(lat, lon) {
      return buildNoaaMapClickUrl(lat, lon, "graphical");
    },
  },
  {
    id: "noaa-discussion",
    label: "NOAA Forecast Discussion",
    description:
      "Meteorologist-written area forecast discussion for the zone covering your point.",
    section: "weather",
    buildUrl(lat, lon) {
      return buildNoaaMapClickUrl(lat, lon);
    },
    resolveUrl(lat, lon) {
      return fetchForecastDiscussionUrl(lat, lon);
    },
  },
  {
    id: "nws-radar",
    label: "NWS Radar",
    description: "Live NOAA weather radar centered near your location.",
    section: "weather",
    buildUrl(lat, lon) {
      return buildNwsRadarUrl(lat, lon);
    },
  },
  {
    id: "nwac",
    label: "NWAC Avalanche Forecast",
    description:
      "Avalanche center forecast for the zone nearest your coordinates.",
    section: "snow",
    embeddable: false,
    buildUrl(_lat, _lon) {
      return "https://avalanche.org/";
    },
    resolveUrl(lat, lon) {
      return resolveAvalancheForecastUrl(lat, lon);
    },
  },
  {
    id: "snotel",
    label: "SNOTEL Snow Depth",
    description:
      "USDA SNOTEL station map showing recent snow depth near your location.",
    section: "snow",
    buildUrl(lat, lon) {
      return `${SNOTEL_SNOW_DEPTH_BASE}&lat=${lat}&lon=${lon}&zoom=14`;
    },
  },
  {
    id: "usfs",
    label: "USFS Snow Depth",
    description:
      "NOAA NOHRSC interactive snow depth map centered on your coordinates.",
    section: "snow",
    embeddable: false,
    buildUrl(lat, lon) {
      // NOAA map at your coordinates (same NSA data as the USFS viewer).
      return buildNohrscSnowDepthEmbedUrl(lat, lon);
    },
  },
  {
    id: "copernicus-sentinel",
    label: "Sentinel Hub (Copernicus)",
    description:
      "Satellite imagery browser to compare recent snow cover and terrain at your point.",
    section: "snow",
    buildUrl(lat, lon) {
      return buildCopernicusBrowserUrl(lat, lon);
    },
  },
  {
    id: "airnow",
    label: "AirNow Interactive Map",
    description:
      "EPA map of official ozone and particle pollution AQI at monitors near you.",
    section: "air",
    buildUrl(lat, lon) {
      const { xmin, xmax, ymin, ymax } = latLonToWebMercatorBbox(lat, lon);
      const params = new URLSearchParams({
        monitors: "ozonepm",
        basemap: "topographic",
        contours: "none",
        xmin: String(xmin),
        xmax: String(xmax),
        ymin: String(ymin),
        ymax: String(ymax),
      });
      return `https://gispub.epa.gov/airnow/?${params}`;
    },
  },
  {
    id: "fire-smoke",
    label: "AirNow Fire & Smoke",
    description:
      "Wildfire smoke and PM2.5 map with extra sensors, fire locations, and smoke plumes.",
    section: "air",
    embeddable: false,
    buildUrl(lat, lon) {
      // SPA reads map camera from hash (#zoom/lat/lon); ?lat/&lng/&zoom query is ignored once the hash is set.
      const zoom = 11;
      return `https://fire.airnow.gov/#${zoom}/${lat}/${lon}`;
    },
  },
  {
    id: "nifc-fires",
    label: "NIFC Active Fires",
    description:
      "National Interagency Fire Center map of current wildland fire incidents.",
    section: "air",
    buildUrl(lat, lon) {
      const loc = `${lat},${lon},9`;
      const params = new URLSearchParams({ location: loc });
      return `https://data-nifc.opendata.arcgis.com/datasets/nifc::current-wildland-fire-incident-locations/explore?${params}`;
    },
  },
  {
    id: "washington-smoke-map",
    label: "Washington Smoke Map",
    description:
      "Washington Dept. of Ecology air quality and smoke map for the state.",
    section: "air",
    embeddable: false,
    buildUrl(_lat, _lon) {
      // maps.airfire.org/wsu now serves the same AirNow Fire & Smoke app as fire.airnow.gov.
      // Ecology’s AirQualityWA map is the state monitor + smoke context tool linked from wasmoke.blogspot.com.
      return "https://airqualitymap.ecology.wa.gov/";
    },
  },
  {
    id: "airfire-bluesky",
    label: "AirFire BlueSky Smoke",
    description: "Modeled smoke forecast runs from the AirFire WebSky viewer.",
    section: "air",
    embeddable: false,
    buildUrl(_lat, _lon) {
      return "https://tools.airfire.org/websky/v2/#viewer";
    },
  },
  {
    id: "caltopo",
    label: "CalTopo",
    description:
      "Online topo map for route planning centered on your coordinates.",
    section: "routeResearch",
    embeddable: false,
    buildUrl(lat, lon) {
      return buildCaltopoMapUrl(lat, lon);
    },
  },
  {
    id: "gaia-gps",
    label: "Gaia GPS",
    description:
      "Gaia GPS web map centered on your location for trails and navigation.",
    section: "routeResearch",
    embeddable: false,
    buildUrl(lat, lon) {
      return buildGaiaGpsMapUrl(lat, lon);
    },
  },
  {
    id: "peakbagger",
    label: "Peakbagger",
    description:
      "Peak database entry or search for the summit nearest your coordinates.",
    section: "routeResearch",
    embeddable: false,
    buildUrl(lat, lon) {
      return buildPeakbaggerRadiusSearchUrl(lat, lon);
    },
    resolveUrl(lat, lon) {
      return fetchNearestPeak(lat, lon);
    },
  },
];

export const DEFAULT_RESOURCE_ID = RESOURCES[0].id;

const LEGACY_RESOURCE_IDS: Record<string, string> = {
  "avalanche-org": "nwac",
};

/** Map removed resource ids to their replacement (e.g. persisted sidebar selection). */
export function normalizeResourceId(id: string): string {
  return LEGACY_RESOURCE_IDS[id] ?? id;
}

export function getResourceEmbedUrl(
  resource: Resource,
  lat: number,
  lon: number,
): string {
  return resource.buildEmbedUrl?.(lat, lon) ?? resource.buildUrl(lat, lon);
}

export function isResourceEmbeddable(resource: Resource): boolean {
  return resource.embeddable !== false;
}

export function firstEmbeddableResourceId(): string {
  return RESOURCES.find(isResourceEmbeddable)?.id ?? DEFAULT_RESOURCE_ID;
}
