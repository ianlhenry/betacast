import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Fix default marker paths for bundlers
// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

interface LocationMapProps {
  lat: number;
  lon: number;
  onCoordsChange: (lat: number, lon: number) => void;
}

function MapClickHandler({
  onCoordsChange,
}: {
  onCoordsChange: (lat: number, lon: number) => void;
}) {
  useMapEvents({
    click(e) {
      onCoordsChange(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function MapRecenter({ lat, lon }: { lat: number; lon: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lon], map.getZoom());
  }, [lat, lon, map]);
  return null;
}

export function LocationMap({ lat, lon, onCoordsChange }: LocationMapProps) {
  return (
    <div className="location-map">
      <MapContainer
        center={[lat, lon]}
        zoom={9}
        scrollWheelZoom
        className="leaflet-map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker
          position={[lat, lon]}
          draggable
          eventHandlers={{
            dragend: (e) => {
              const { lat: newLat, lng: newLon } = e.target.getLatLng();
              onCoordsChange(newLat, newLon);
            },
          }}
        />
        <MapClickHandler onCoordsChange={onCoordsChange} />
        <MapRecenter lat={lat} lon={lon} />
      </MapContainer>
    </div>
  );
}
