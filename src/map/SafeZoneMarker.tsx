import { Circle, Popup } from 'react-leaflet'
import type { SafeZone } from './CrisisMap'

interface SafeZoneMarkerProps {
  zone: SafeZone
}

export function SafeZoneMarker({ zone }: SafeZoneMarkerProps) {
  return (
    <Circle
      center={[zone.latitude, zone.longitude]}
      radius={zone.radiusMeters}
      pathOptions={{
        color: '#22d3ee',
        fillColor: '#22d3ee',
        fillOpacity: 0.12,
        weight: 2,
      }}
    >
      <Popup>
        <div className="min-w-44 text-slate-800">
          <p className="font-bold">{zone.name}</p>
          <p className="mt-1 text-sm">{zone.description}</p>
        </div>
      </Popup>
    </Circle>
  )
}
