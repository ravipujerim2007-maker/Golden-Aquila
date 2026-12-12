import { Building2, Clock3, MapPin, TriangleAlert } from 'lucide-react'
import { DashboardCard } from '../components/DashboardCard'
import { PageHeader } from '../components/PageHeader'
import { StatusBadge } from '../components/StatusBadge'
import { Button } from '../components/Button'
import { CrisisMap, type SafeZone } from '../map'
import type { Hazard, Shelter } from '../types'
import { useEffect, useState } from 'react'
import { RoutePanel, type RoutePanelResult, type RouteSelection } from '../map'
import { createSyntheticGraph } from '../features/routing/graph'
import {
  applyHazardsToGraph,
  findSafeShelter,
} from '../features/routing/routeService'
import {
  fetchActiveHazards,
  subscribeToActiveHazards,
} from '../data/hazardService'
import {
  fetchShelters,
  subscribeToShelters,
} from '../data/shelterService'
import { isSupabaseConfigured } from '../lib/supabase'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import {
  cacheEmergencyContacts,
  cacheShelterDirectory,
  readCachedShelterDirectory,
  type EmergencyContact,
} from '../offline/offlineDb'

const shelters = [
  { name: 'Riverside Community Hall', area: 'Old Riverside', distance: '1.2 km', status: 'Open', capacity: '42%' },
  { name: 'Central High School', area: 'North District', distance: '2.8 km', status: 'Open', capacity: '68%' },
  { name: 'Civic Emergency Center', area: 'Market Ward', distance: '4.1 km', status: 'Full', capacity: '100%' },
]

const mapShelters: Shelter[] = [
  {
    id: 'shelter-riverside',
    name: 'Riverside Community Hall',
    address: '12 Riverside Road',
    location: { latitude: 17.3905, longitude: 78.4805 },
    status: 'open',
    resources: {
      capacity: 320,
      occupiedBeds: 140,
      availableCapacity: 180,
      foodUnits: 420,
      waterLiters: 1900,
      medicalKits: 38,
      hasMedicalStaff: true,
      hasAccessibilitySupport: true,
      lastUpdatedAt: '2026-12-12T12:00:00+05:30',
    },
    createdAt: '2026-12-12T08:00:00+05:30',
    updatedAt: '2026-12-12T12:00:00+05:30',
  },
  {
    id: 'shelter-central',
    name: 'Central High School',
    address: '48 Central Avenue',
    location: { latitude: 17.397, longitude: 78.489 },
    status: 'open',
    resources: {
      capacity: 400,
      occupiedBeds: 272,
      availableCapacity: 128,
      foodUnits: 610,
      waterLiters: 2800,
      medicalKits: 52,
      hasMedicalStaff: true,
      hasAccessibilitySupport: true,
      lastUpdatedAt: '2026-12-12T12:05:00+05:30',
    },
    createdAt: '2026-12-12T08:00:00+05:30',
    updatedAt: '2026-12-12T12:05:00+05:30',
  },
  {
    id: 'shelter-civic',
    name: 'Civic Emergency Center',
    address: '8 Market Square',
    location: { latitude: 17.378, longitude: 78.497 },
    status: 'full',
    resources: {
      capacity: 500,
      occupiedBeds: 500,
      availableCapacity: 0,
      foodUnits: 90,
      waterLiters: 500,
      medicalKits: 20,
      hasMedicalStaff: true,
      hasAccessibilitySupport: false,
      lastUpdatedAt: '2026-12-12T11:50:00+05:30',
    },
    createdAt: '2026-12-12T08:00:00+05:30',
    updatedAt: '2026-12-12T11:50:00+05:30',
  },
]

const mapHazards: Hazard[] = [
  {
    id: 'hazard-river',
    type: 'floodedRoad',
    severity: 'critical',
    location: { latitude: 17.386, longitude: 78.478 },
    description: 'Deep flooding across Riverside Road.',
    roadSegment: 'e16',
    isVerified: true,
    reportedAt: '2026-12-12T11:58:00+05:30',
    expiresAt: null,
    verifiedAt: '2026-12-12T12:03:00+05:30',
    verifiedByUserId: 'admin-1',
  },
  {
    id: 'hazard-market',
    type: 'waterlogging',
    severity: 'moderate',
    location: { latitude: 17.381, longitude: 78.491 },
    description: 'Moderate waterlogging near Market Ward.',
    roadSegment: 'e38',
    isVerified: true,
    reportedAt: '2026-12-12T11:42:00+05:30',
    expiresAt: null,
    verifiedAt: '2026-12-12T11:48:00+05:30',
    verifiedByUserId: 'admin-1',
  },
  {
    id: 'hazard-north',
    type: 'blockedRoad',
    severity: 'high',
    location: { latitude: 17.402, longitude: 78.487 },
    description: 'Road blocked by debris and fallen trees.',
    roadSegment: 'e49',
    isVerified: false,
    reportedAt: '2026-12-12T12:10:00+05:30',
    expiresAt: null,
    verifiedAt: null,
    verifiedByUserId: null,
  },
]

const safeZones: SafeZone[] = [
  {
    id: 'safe-central',
    name: 'Central Safe Zone',
    description: 'Higher-ground evacuation and information point.',
    latitude: 17.392,
    longitude: 78.497,
    radiusMeters: 650,
  },
]

export function CitizenDashboard() {
  const [routeCoordinates, setRouteCoordinates] = useState<[number, number][]>([])
  const [routeResult, setRouteResult] = useState<RoutePanelResult | null>(null)
  const [noRoute, setNoRoute] = useState(false)
  const [activeShelters, setActiveShelters] = useState<Shelter[]>(mapShelters)
  const [activeHazards, setActiveHazards] = useState<Hazard[]>(mapHazards)
  const [currentSelection, setCurrentSelection] = useState<RouteSelection | null>(null)
  const [rerouteMessage, setRerouteMessage] = useState('')
  const isOnline = useOnlineStatus()
  const [cachedDirectory, setCachedDirectory] = useState(false)
  const [synchronizedAt, setSynchronizedAt] = useState<string | null>(null)

  useEffect(() => {
    if (!isOnline) {
      setCachedDirectory(false)
      setActiveHazards([])
      setRouteCoordinates([])
      setRouteResult(null)
      setNoRoute(true)
      void readCachedShelterDirectory()
        .then((cache) => {
          if (cache) {
            setActiveShelters(cache.shelters)
            setCachedDirectory(true)
            setSynchronizedAt(cache.synchronizedAt)
          } else {
            setActiveShelters([])
            setRerouteMessage('No cached shelter directory is available on this device.')
          }
        })
        .catch(() => {
          setActiveShelters([])
          setRerouteMessage('Offline shelter cache could not be read.')
        })
      return
    }

    if (isSupabaseConfigured) {
      void Promise.all([fetchShelters(), fetchActiveHazards()])
        .then(async ([databaseShelters, databaseHazards]) => {
          if (databaseShelters.length > 0) {
            setActiveShelters(databaseShelters)
            const lastSync = await cacheShelterDirectory(databaseShelters)
            setCachedDirectory(true)
            setSynchronizedAt(lastSync)
          }
          setActiveHazards(databaseHazards)
        })
        .catch((error: unknown) => {
          console.warn('Database unavailable; using mock map data.', error)
        })
    }

    const emergencyContacts: EmergencyContact[] = [
      { id: 'police', name: 'Police', phone: '100', type: 'police' },
      { id: 'fire', name: 'Fire Service', phone: '101', type: 'fire' },
      { id: 'ambulance', name: 'Ambulance', phone: '108', type: 'ambulance' },
      { id: 'disaster', name: 'Disaster Helpline', phone: '112', type: 'disaster' },
    ]
    void cacheEmergencyContacts(emergencyContacts)

    const hazardChannel = subscribeToActiveHazards((hazards) => {
      setActiveHazards(hazards)
      setRerouteMessage('Verified hazard data changed. Route recalculated.')
    })
    const shelterChannel = subscribeToShelters(() => {
      void fetchShelters()
        .then((shelters) => {
          if (shelters.length > 0) setActiveShelters(shelters)
          setRerouteMessage('Shelter availability changed. Route recalculated.')
        })
        .catch((error: unknown) => {
          console.warn('Unable to refresh shelter data.', error)
        })
    })

    return () => {
      if (hazardChannel) void hazardChannel.unsubscribe()
      if (shelterChannel) void shelterChannel.unsubscribe()
    }
  }, [isOnline])

  const calculateRouteForSelection = (
    { startNodeId, requiredBeds }: RouteSelection,
    shelters: Shelter[],
    hazards: Hazard[],
  ) => {
    const baseGraph = createSyntheticGraph()
    const hazardEdgeIds = new Map(
      hazards.map((hazard) => [
        hazard.id,
        hazard.roadSegment ? [hazard.roadSegment] : [],
      ] as [string, string[]]),
    )
    const graph = applyHazardsToGraph(baseGraph, hazards, hazardEdgeIds)
    const shelterNodeIds = new Map(
      shelters.map((shelter) => {
        let nearestNodeId = ''
        let nearestDistance = Number.POSITIVE_INFINITY

        graph.nodes.forEach((node) => {
          const latitudeDelta = node.location.latitude - shelter.location.latitude
          const longitudeDelta = node.location.longitude - shelter.location.longitude
          const distance = Math.hypot(latitudeDelta, longitudeDelta)
          if (distance < nearestDistance) {
            nearestDistance = distance
            nearestNodeId = node.id
          }
        })

        return [shelter.id, nearestNodeId] as [string, string]
      }),
    )

    const result = findSafeShelter(
      graph,
      startNodeId,
      shelters,
      shelterNodeIds,
      hazards,
      {
        hazardEdgeIds,
      },
      requiredBeds,
    )

    if (!result) {
      setRouteResult(null)
      setRouteCoordinates([])
      setNoRoute(true)
      return
    }

    const coordinates = result.route.nodeIds.map((nodeId): [number, number] => {
      const node = graph.nodes.get(nodeId)
      return node ? [node.location.latitude, node.location.longitude] : [17.385, 78.4867]
    })

    setRouteResult({
      shelter: result.shelter,
      distanceMeters: result.route.totalDistanceMeters,
      nodeIds: result.route.nodeIds,
    })
    setRouteCoordinates(coordinates)
    setNoRoute(false)
    return result
  }

  useEffect(() => {
    if (!currentSelection) return

    const previousRoute = routeResult
    const result = calculateRouteForSelection(
      currentSelection,
      activeShelters,
      activeHazards,
    )

    if (previousRoute && result) {
      const routeChanged =
        previousRoute.shelter.id !== result.shelter.id ||
        previousRoute.nodeIds.join('|') !== result.route.nodeIds.join('|')
      if (routeChanged) {
        setRerouteMessage('Live update changed your shelter or route.')
      }
    }
  }, [activeHazards, activeShelters, currentSelection])

  const calculateRoute = (selection: RouteSelection) => {
    if (!isOnline) {
      setRouteResult(null)
      setRouteCoordinates([])
      setNoRoute(true)
      setRerouteMessage(
        synchronizedAt
          ? `Offline: cached shelters last synchronized ${new Date(synchronizedAt).toLocaleString()} are not live safety data.`
          : 'Offline: route confirmation is unavailable without live verified data.',
      )
      return
    }
    setCurrentSelection(selection)
    setRerouteMessage('')
    calculateRouteForSelection(selection, activeShelters, activeHazards)
  }

  return (
    <>
      <PageHeader
        title="Citizen Dashboard"
        description="Live shelter availability and flood safety overview"
        action={<Button><MapPin size={17} />Find nearest shelter</Button>}
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard title="Nearby shelters" value="12" detail="3 currently open" icon={Building2} accent="cyan" />
        <DashboardCard title="Active hazards" value="7" detail="2 require attention" icon={TriangleAlert} accent="red" />
        <DashboardCard title="Safe route" value="18 min" detail="Via Central Avenue" icon={Clock3} accent="emerald" />
        <DashboardCard title="Your area" value="Moderate" detail="Riverside District" icon={MapPin} accent="amber" />
      </section>

      <section className="mt-6">
        <article className="rounded-xl border border-slate-800 bg-slate-900 p-3 sm:p-4">
          <div className="mb-4 flex items-center justify-between px-1">
            <div>
              <h2 className="font-semibold text-white">Crisis Map</h2>
              <p className="mt-1 text-xs text-slate-500">Shelters, verified hazards, and safe zones</p>
            </div>
            <StatusBadge status={!isOnline ? 'Offline cached' : 'Live'} />
          </div>
          {!isOnline ? (
            <p className="mb-3 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              Offline mode: shelter records are potentially outdated and live hazard/road safety data is unavailable.
              {cachedDirectory && synchronizedAt
                ? ` Last synchronized ${new Date(synchronizedAt).toLocaleString()}.`
                : ' No cached shelter synchronization timestamp is available.'}
            </p>
          ) : null}
          <CrisisMap
            shelters={activeShelters}
            hazards={activeHazards}
            safeZones={safeZones}
            routeCoordinates={routeCoordinates}
          />
        </article>
      </section>

      <section className="mt-6">
        <RoutePanel
          onCalculate={calculateRoute}
          result={routeResult}
          noRoute={noRoute}
          updateMessage={rerouteMessage}
          disabled={!isOnline}
        />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <article className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
          <div className="border-b border-slate-800 px-5 py-4">
            <h2 className="font-semibold text-white">Nearest Relief Shelters</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead className="bg-slate-950/40 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Shelter</th>
                  <th className="px-5 py-3 font-semibold">Distance</th>
                  <th className="px-5 py-3 font-semibold">Capacity</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {shelters.map((shelter) => (
                  <tr key={shelter.name} className="text-sm text-slate-300">
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-100">{shelter.name}</p>
                      <p className="mt-1 text-xs text-slate-500">{shelter.area}</p>
                    </td>
                    <td className="px-5 py-4">{shelter.distance}</td>
                    <td className="px-5 py-4">{shelter.capacity}</td>
                    <td className="px-5 py-4"><StatusBadge status={shelter.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <aside className="rounded-xl border border-red-500/20 bg-red-500/5 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-red-500/15 p-2.5 text-red-300">
              <TriangleAlert size={20} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-red-300">Active warning</p>
              <h2 className="mt-1 font-semibold text-white">Riverbank road closure</h2>
            </div>
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-400">
            Water level is rising near Riverside Road. Avoid the eastern route and use Central Avenue.
          </p>
          <Button variant="danger" className="mt-5 w-full">View safety alert</Button>
        </aside>
      </section>
    </>
  )
}
