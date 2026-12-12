import { useEffect, useState } from 'react'
import { Building2, Droplets, Utensils, Users } from 'lucide-react'
import { DashboardCard } from '../components/DashboardCard'
import { PageHeader } from '../components/PageHeader'
import { StatusBadge } from '../components/StatusBadge'
import { Button } from '../components/Button'
import type { Shelter } from '../types'
import { isSupabaseConfigured } from '../lib/supabase'
import {
  fetchShelters,
  subscribeToShelters,
  updateShelterManagement,
  validateShelterResourceUpdate,
  type ShelterResourceUpdate,
} from '../data/shelterService'

const mockShelters: Shelter[] = [
  {
    id: 'mock-riverside',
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
]

export function ShelterManagement() {
  const [shelters, setShelters] = useState<Shelter[]>(mockShelters)
  const [selected, setSelected] = useState<Shelter>(mockShelters[0])
  const [totalBeds, setTotalBeds] = useState(320)
  const [occupiedBeds, setOccupiedBeds] = useState(140)
  const [foodStock, setFoodStock] = useState(420)
  const [medicalSupplies, setMedicalSupplies] = useState(38)
  const [status, setStatus] = useState<'open' | 'full' | 'closed'>('open')
  const [message, setMessage] = useState('')

  const loadShelters = () => {
    if (!isSupabaseConfigured) return
    void fetchShelters()
      .then((data) => {
        if (data.length > 0) {
          setShelters(data)
          setSelected(data[0])
        }
      })
      .catch((error: unknown) => {
        setMessage(error instanceof Error ? error.message : 'Unable to load shelters.')
      })
  }

  useEffect(() => {
    loadShelters()
    if (!isSupabaseConfigured) return

    const channel = subscribeToShelters(loadShelters)
    return () => {
      if (channel) void channel.unsubscribe()
    }
  }, [])

  useEffect(() => {
    setTotalBeds(selected.resources.capacity)
    setOccupiedBeds(selected.resources.occupiedBeds)
    setFoodStock(selected.resources.foodUnits)
    setMedicalSupplies(selected.resources.medicalKits)
    setStatus(selected.status)
  }, [selected])

  const availableBeds = Math.max(0, totalBeds - occupiedBeds)

  const save = async () => {
    setMessage('')
    const update: ShelterResourceUpdate = {
      totalBeds,
      occupiedBeds,
      foodStock,
      medicalSupplies,
      status: status === 'closed'
        ? 'closed'
        : availableBeds === 0
          ? 'full'
          : status,
    }

    try {
      validateShelterResourceUpdate(update)
      const isMockShelter = selected.id.startsWith('mock-')

      if (isSupabaseConfigured && !isMockShelter) {
        await updateShelterManagement(selected.id, update)
        setMessage('Shelter resources updated.')
        await loadShelters()
      } else {
        if (isMockShelter) {
          const nextStatus =
            update.status === 'closed'
              ? 'closed'
              : update.status === 'full'
                ? 'full'
                : availableBeds === 0
                  ? 'full'
                  : 'open'
          const updated: Shelter = {
            ...selected,
            status: nextStatus,
            resources: {
              ...selected.resources,
              capacity: update.totalBeds,
              occupiedBeds: update.occupiedBeds,
              availableCapacity: availableBeds,
              foodUnits: update.foodStock,
              medicalKits: update.medicalSupplies,
              lastUpdatedAt: new Date().toISOString(),
            },
          }
          setSelected(updated)
          setShelters((current) =>
            current.map((shelter) =>
              shelter.id === updated.id ? updated : shelter,
            ),
          )
          setStatus(nextStatus)
        }
        setMessage(
          isMockShelter
            ? 'Mock shelter updated locally. Add a real database shelter and sign in as an administrator to save remotely.'
            : 'Mock mode: shelter values validated.',
        )
      }
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Unable to update shelter.')
    }
  }

  const totalPeople = shelters.reduce(
    (sum, shelter) => sum + shelter.resources.occupiedBeds,
    0,
  )
  const totalCapacity = shelters.reduce(
    (sum, shelter) => sum + shelter.resources.capacity,
    0,
  )

  return (
    <>
      <PageHeader
        title="Shelter Management"
        description="Monitor capacity and resources across relief locations"
      />

      {message ? (
        <p className="mb-4 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-300">
          {message}
        </p>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard title="Total shelters" value={String(shelters.length)} detail="Across active districts" icon={Building2} accent="cyan" />
        <DashboardCard title="People accommodated" value={String(totalPeople)} detail={`${totalCapacity > 0 ? Math.round((totalPeople / totalCapacity) * 100) : 0}% of total capacity`} icon={Users} accent="emerald" />
        <DashboardCard title="Water stock" value={`${shelters.reduce((sum, shelter) => sum + shelter.resources.waterLiters, 0)} L`} detail="Across active shelters" icon={Droplets} accent="cyan" />
        <DashboardCard title="Food stock" value={String(shelters.reduce((sum, shelter) => sum + shelter.resources.foodUnits, 0))} detail="Estimated meal units" icon={Utensils} accent="amber" />
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <article className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-slate-950/40 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Shelter</th>
                  <th className="px-5 py-3 font-semibold">Beds</th>
                  <th className="px-5 py-3 font-semibold">Available</th>
                  <th className="px-5 py-3 font-semibold">Food</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {shelters.map((shelter) => (
                  <tr key={shelter.id} className="text-sm text-slate-300">
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-100">{shelter.name}</p>
                      <p className="mt-1 text-xs text-slate-500">{shelter.address}</p>
                    </td>
                    <td className="px-5 py-4">{shelter.resources.occupiedBeds} / {shelter.resources.capacity}</td>
                    <td className="px-5 py-4">{shelter.resources.availableCapacity}</td>
                    <td className="px-5 py-4">{shelter.resources.foodUnits}</td>
                    <td className="px-5 py-4"><StatusBadge status={shelter.status} /></td>
                    <td className="px-5 py-4">
                      <Button
                        variant="secondary"
                        className="min-h-8 px-3 py-1"
                        onClick={() => setSelected(shelter)}
                      >
                        Manage
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <aside className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="font-semibold text-white">Manage {selected.name}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-300">
              Total beds
              <input type="number" min={0} value={totalBeds} onChange={(event) => setTotalBeds(Math.max(0, Number(event.target.value) || 0))} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-300">
              Occupied beds
              <input type="number" min={0} value={occupiedBeds} onChange={(event) => setOccupiedBeds(Math.max(0, Number(event.target.value) || 0))} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-300">
              Food stock
              <input type="number" min={0} value={foodStock} onChange={(event) => setFoodStock(Math.max(0, Number(event.target.value) || 0))} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-300">
              Medical supplies
              <input type="number" min={0} value={medicalSupplies} onChange={(event) => setMedicalSupplies(Math.max(0, Number(event.target.value) || 0))} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm" />
            </label>
          </div>

          <label className="mt-4 block text-sm font-medium text-slate-300">
            Shelter status
            <select value={status} onChange={(event) => setStatus(event.target.value as 'open' | 'full' | 'closed')} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm">
              <option value="open">Open</option>
              <option value="full">Full</option>
              <option value="closed">Closed</option>
            </select>
          </label>

          <div className="mt-4 rounded-lg bg-slate-950 p-3 text-sm">
            <span className="text-slate-500">Available beds:</span>{' '}
            <strong className={availableBeds === 0 ? 'text-amber-300' : 'text-emerald-300'}>{availableBeds}</strong>
          </div>

          {occupiedBeds > totalBeds ? (
            <p className="mt-3 text-xs text-red-300">Occupied beds cannot exceed total beds.</p>
          ) : null}

          <Button className="mt-5 w-full" onClick={() => void save()}>
            Save shelter resources
          </Button>
        </aside>
      </div>
    </>
  )
}
