import { Navigation, RouteOff } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../components/Button'
import type { Shelter } from '../types'

export interface RouteSelection {
  startNodeId: string
  requiredBeds: number
}

export interface RoutePanelResult {
  shelter: Shelter
  distanceMeters: number
  nodeIds: string[]
}

interface RoutePanelProps {
  onCalculate: (selection: RouteSelection) => void
  result: RoutePanelResult | null
  noRoute: boolean
  updateMessage?: string
  disabled?: boolean
}

export function RoutePanel({
  onCalculate,
  result,
  noRoute,
  updateMessage = '',
  disabled = false,
}: RoutePanelProps) {
  const [startNodeId, setStartNodeId] = useState('n1')
  const [requiredBeds, setRequiredBeds] = useState(10)

  return (
    <aside className="rounded-xl border border-slate-800 bg-slate-900 p-5">
      <h2 className="font-semibold text-white">Find a safe shelter</h2>
      <p className="mt-1 text-xs text-slate-500">Calculated with the local Dijkstra road graph</p>

      <label className="mt-5 block text-sm font-medium text-slate-300">
        Starting location
        <select
          value={startNodeId}
          onChange={(event) => setStartNodeId(event.target.value)}
          className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-slate-100 outline-none focus:border-cyan-500"
        >
          <option value="n1">Riverside (n1)</option>
          <option value="n6">West Junction (n6)</option>
          <option value="n10">South Junction (n10)</option>
        </select>
      </label>

      <label className="mt-4 block text-sm font-medium text-slate-300">
        Required bed capacity
        <input
          type="number"
          min={1}
          max={500}
          value={requiredBeds}
          onChange={(event) => setRequiredBeds(Math.max(1, Number(event.target.value) || 1))}
          className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-slate-100 outline-none focus:border-cyan-500"
        />
      </label>

      <Button
        className="mt-5 w-full"
        disabled={disabled}
        onClick={() => onCalculate({ startNodeId, requiredBeds })}
      >
        <Navigation size={17} />
        Calculate safe route
      </Button>

      {updateMessage ? (
        <p className="mt-4 rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-3 py-2 text-xs text-cyan-200">
          {updateMessage}
        </p>
      ) : null}

      {noRoute ? (
        <div className="mt-4 flex gap-3 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-200">
          <RouteOff size={18} className="mt-0.5 shrink-0" />
          <p>No reachable eligible shelter is available for this request.</p>
        </div>
      ) : null}

      {result ? (
        <div className="mt-4 rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-cyan-300">Destination</p>
          <p className="mt-1 font-semibold text-white">{result.shelter.name}</p>
          <p className="mt-1 text-xs text-slate-400">{result.shelter.address}</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <span className="text-slate-500">Route distance</span>
            <strong className="text-slate-200">{(result.distanceMeters / 1000).toFixed(2)} km</strong>
            <span className="text-slate-500">Available beds</span>
            <strong className="text-slate-200">{result.shelter.resources.availableCapacity}</strong>
            <span className="text-slate-500">Status</span>
            <strong className="capitalize text-emerald-300">{result.shelter.status}</strong>
          </div>
        </div>
      ) : null}
    </aside>
  )
}
