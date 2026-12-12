import { divIcon, type DivIcon } from 'leaflet'
import { Marker, Popup } from 'react-leaflet'
import type { Hazard, HazardSeverity } from '../types'

interface HazardMarkerProps {
  hazard: Hazard
}

const severityColors: Record<HazardSeverity, string> = {
  low: '#22c55e',
  moderate: '#eab308',
  high: '#f97316',
  critical: '#ef4444',
}

function createHazardIcon(severity: HazardSeverity): DivIcon {
  return divIcon({
    className: 'crisis-div-icon',
    html: `<span class="map-marker map-marker-hazard" style="--marker-color:${severityColors[severity]}" aria-label="${severity} hazard"></span>`,
    iconSize: [26, 26],
    iconAnchor: [13, 26],
    popupAnchor: [0, -24],
  })
}

export function HazardMarker({ hazard }: HazardMarkerProps) {
  return (
    <Marker
      position={[hazard.location.latitude, hazard.location.longitude]}
      icon={createHazardIcon(hazard.severity)}
    >
      <Popup>
        <div className="min-w-48 text-slate-800">
          <p className="font-bold capitalize">{hazard.type.replace(/([A-Z])/g, ' $1')}</p>
          <p className="mt-1 text-sm">{hazard.description}</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <span>Severity</span>
            <strong className="capitalize">{hazard.severity}</strong>
            <span>Verification</span>
            <strong>{hazard.isVerified ? 'Verified' : 'Pending'}</strong>
          </div>
        </div>
      </Popup>
    </Marker>
  )
}
