import { divIcon, type DivIcon } from 'leaflet'
import { Marker, Popup } from 'react-leaflet'
import type { Shelter } from '../types'

interface ShelterMarkerProps {
  shelter: Shelter
}

const shelterIcon: DivIcon = divIcon({
  className: 'crisis-div-icon',
  html: '<span class="map-marker map-marker-shelter" aria-label="Relief shelter"></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -26],
})

export function ShelterMarker({ shelter }: ShelterMarkerProps) {
  const available = shelter.resources.availableCapacity

  return (
    <Marker
      position={[shelter.location.latitude, shelter.location.longitude]}
      icon={shelterIcon}
    >
      <Popup>
        <div className="min-w-48 text-slate-800">
          <p className="font-bold">{shelter.name}</p>
          <p className="mt-1 text-xs">{shelter.address}</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <span>Status</span>
            <strong className="capitalize">{shelter.status}</strong>
            <span>Available</span>
            <strong>{available} places</strong>
            <span>Water</span>
            <strong>{shelter.resources.waterLiters} L</strong>
            <span>Food</span>
            <strong>{shelter.resources.foodUnits} units</strong>
          </div>
        </div>
      </Popup>
    </Marker>
  )
}
