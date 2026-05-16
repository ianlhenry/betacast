/**
 * RIDGE2 bookmark URLs: https://www.weather.gov/radarfaq ("How do I save my preferences?")
 * Template from a working composite-reflectivity (cref) settings blob; center is [lon, lat].
 */
export function buildNwsRadarUrl(lat: number, lon: number): string {
  const settings = {
    agenda: {
      id: "local",
      center: [lon, lat],
      zoom: 8,
      filter: "WSR-88D",
      layer: "cref",
      transparent: true,
      alertsOverlay: true,
      stationIconsOverlay: true,
    },
    base: "standard",
    county: false,
    cwa: false,
    state: false,
    menu: true,
    shortFusedOnly: true,
  };
  const base64 = btoa(JSON.stringify(settings));
  return `https://radar.weather.gov/?settings=v1_${encodeURIComponent(base64)}`;
}
