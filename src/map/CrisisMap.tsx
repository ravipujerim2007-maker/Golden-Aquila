import { MapContainer, TileLayer, ZoomControl } from 'react-leaflet'
import { useEffect } from 'react'
import { latLngBounds, type LatLngExpression } from 'leaflet'
import { Polyline, useMap } from 'react-leaflet'
import type { Hazard, Shelter } from '../types'
import { HazardMarker } from './HazardMarker'
import { MapControls } from './MapControls'
import { SafeZoneMarker } from './SafeZoneMarker'
import { ShelterMarker } from './ShelterMarker'

export interface SafeZone {
  id: string
  name: string
  description: string
  latitude: number
  longitude: number
  radiusMeters: number
}

interface CrisisMapProps {
  shelters: Shelter[]
  hazards: Hazard[]
  safeZones: SafeZone[]
  routeCoordinates?: LatLngExpression[]
}

function FitRoute({ coordinates }: { coordinates: LatLngExpression[] }) {
  const map = useMap()

  useEffect(() => {
    if (coordinates.length > 1) {
      map.fitBounds(latLngBounds(coordinates), { padding: [35, 35] })
    }
  }, [coordinates, map])

  return null
}

export function CrisisMap({ shelters, hazards, safeZones, routeCoordinates = [] }: CrisisMapProps) {
  return (
    <div className="relative h-[420px] w-full overflow-hidden rounded-xl border border-slate-800 sm:h-[520px]">
      <MapContainer
        center={[17.385, 78.4867]}
        zoom={13}
        scrollWheelZoom
        zoomControl={false}
        className="h-full w-full bg-slate-900"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <ZoomControl position="topright" />

        {shelters.map((shelter) => (
          <ShelterMarker key={shelter.id} shelter={shelter} />
        ))}

        {hazards.map((hazard) => (
          <HazardMarker key={hazard.id} hazard={hazard} />
        ))}

        {safeZones.map((zone) => (
          <SafeZoneMarker key={zone.id} zone={zone} />
        ))}

        {routeCoordinates.length > 1 ? (
          <>
            <Polyline
              positions={routeCoordinates}
              pathOptions={{ color: '#22d3ee', weight: 6, opacity: 0.9 }}
            />
            <FitRoute coordinates={routeCoordinates} />
          </>
        ) : null}

        <MapControls />
      </MapContainer>
    </div>
  )
}
