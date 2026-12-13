import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import type { Incident } from '../types';
import { useLanguage } from '../i18n';
function Recenter({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center[0], center[1], map]);
  return null;
}
const markerColors: Record<string, string> = {
  pending_review: '#F5A33B',
  verified: '#1A5C4B',
  resolved: '#87958F',
  expired: '#E4574F',
  rejected: '#87958F',
};
export default function MapPanel({
  incidents,
  selectedId,
  onSelect,
  center = [7.45, 80.15],
}: {
  incidents: Incident[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  center?: [number, number];
}) {
  const { t } = useLanguage();
  return (
    <div className="map-panel" aria-label="Map of community-submitted reports">
      <MapContainer center={center} zoom={7} scrollWheelZoom={false} className="leaflet-map">
        <Recenter center={center} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {incidents
          .filter((i) => i.status !== 'rejected')
          .map((incident) => (
            <CircleMarker
              key={incident._id}
              center={[incident.coordinates.latitude, incident.coordinates.longitude]}
              radius={selectedId === incident._id ? 10 : 7}
              pathOptions={{
                color: '#FFFFFF',
                weight: 3,
                fillColor: markerColors[incident.status] || '#1A5C4B',
                fillOpacity: 1,
              }}
              eventHandlers={{ click: () => onSelect?.(incident._id) }}
            >
              <Popup>
                <div className="map-popup">
                  <strong>{incident.title}</strong>
                  <span>
                    {incident.district} ·{' '}
                    {incident.isDemo
                      ? t('incident.sampleData')
                      : new Date(incident.createdAt).toLocaleString()}
                  </span>
                  <Link to={`/reports/${incident._id}`}>{t('map.view')}</Link>
                </div>
              </Popup>
            </CircleMarker>
          ))}
      </MapContainer>
      <div className="map-overlay-note">
        <span className="map-live-dot" /> {t('map.notWarning')}
      </div>
    </div>
  );
}
