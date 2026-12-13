import { MapContainer, TileLayer, CircleMarker, useMapEvents } from 'react-leaflet';
import { useLanguage } from '../i18n';

type Point = { latitude: number; longitude: number } | null;
function ClickToSet({ onPick }: { onPick: (point: Point) => void }) {
  useMapEvents({
    click(event) {
      onPick({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    },
  });
  return null;
}
export default function LocationPicker({
  value,
  onChange,
}: {
  value: Point;
  onChange: (point: Point) => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="location-picker">
      <MapContainer
        center={[7.45, 80.15]}
        zoom={7}
        scrollWheelZoom={false}
        className="location-picker-map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickToSet onPick={onChange} />
        {value && (
          <CircleMarker
            center={[value.latitude, value.longitude]}
            radius={8}
            pathOptions={{ color: '#FFFFFF', weight: 3, fillColor: '#E4574F', fillOpacity: 1 }}
          />
        )}
      </MapContainer>
      <div className={value ? 'location-picker-status is-set' : 'location-picker-status'}>
        <span className="location-picker-dot" />
        {value
          ? `${t('map.selected')} · ${value.latitude.toFixed(3)}, ${value.longitude.toFixed(3)}`
          : t('map.pick')}
      </div>
    </div>
  );
}
