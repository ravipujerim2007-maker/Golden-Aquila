import { useEffect, useState } from 'react'
import { Building2, CheckCircle2, Clock3, TriangleAlert, XCircle } from 'lucide-react'
import { DashboardCard } from '../components/DashboardCard'
import { PageHeader } from '../components/PageHeader'
import { StatusBadge } from '../components/StatusBadge'
import { Button } from '../components/Button'
import { isSupabaseConfigured } from '../lib/supabase'
import {
  approveHazardReport,
  fetchPendingReports,
  rejectHazardReport,
  type PendingReportRow,
} from '../data/reportService'
import { fetchActiveHazards } from '../data/hazardService'
import type { Hazard } from '../types'

const mockReports = [
  { id: 'HZ-1048', type: 'Flooded road', area: 'East Bridge', severity: 'Critical', status: 'Pending', time: '8 min ago' },
  { id: 'HZ-1047', type: 'Blocked road', area: 'Station Road', severity: 'Moderate', status: 'Verified', time: '21 min ago' },
  { id: 'HZ-1046', type: 'Waterlogging', area: 'Market Ward', severity: 'Low', status: 'Pending', time: '34 min ago' },
]

export function AdminDashboard() {
  const [pendingReports, setPendingReports] = useState<PendingReportRow[]>([])
  const [verifiedHazards, setVerifiedHazards] = useState<Hazard[]>([])
  const [selectedReport, setSelectedReport] = useState<PendingReportRow | null>(null)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState('')

  const loadDatabaseData = async () => {
    if (!isSupabaseConfigured) return
    try {
      const [pending, verified] = await Promise.all([
        fetchPendingReports(),
        fetchActiveHazards(),
      ])
      setPendingReports(pending)
      setVerifiedHazards(verified)
    } catch (error: unknown) {
      setActionMessage(
        error instanceof Error ? error.message : 'Unable to load report data.',
      )
    }
  }

  useEffect(() => {
    void loadDatabaseData()
  }, [])

  const approve = async (reportId: string) => {
    if (processingId) return
    setProcessingId(reportId)
    setActionMessage('')
    try {
      await approveHazardReport(reportId)
      setSelectedReport(null)
      setActionMessage('Report approved. The verified hazard is now active for routing.')
      await loadDatabaseData()
    } catch (error: unknown) {
      setActionMessage(
        error instanceof Error ? error.message : 'Unable to approve report.',
      )
    } finally {
      setProcessingId(null)
    }
  }

  const reject = async (reportId: string) => {
    if (processingId) return
    const reason = window.prompt('Enter the rejection reason:')
    if (!reason) return

    setProcessingId(reportId)
    setActionMessage('')
    try {
      await rejectHazardReport(reportId, reason)
      setSelectedReport(null)
      setActionMessage('Report rejected. It will not affect routing.')
      await loadDatabaseData()
    } catch (error: unknown) {
      setActionMessage(
        error instanceof Error ? error.message : 'Unable to reject report.',
      )
    } finally {
      setProcessingId(null)
    }
  }

  const reportRows = pendingReports.length > 0
    ? pendingReports.map((report) => {
        const hazard = Array.isArray(report.hazards)
          ? report.hazards[0]
          : report.hazards
        return {
          id: report.id,
          type: hazard?.type ?? 'Pending hazard',
          location: report.location ?? 'Location unavailable',
          severity: hazard?.severity ?? 'moderate',
          status: 'Pending',
          time: new Date(report.created_at).toLocaleString(),
          data: report,
        }
      })
    : mockReports.map((report) => ({
        id: report.id,
        type: report.type,
        location: report.area,
        severity: report.severity,
        status: report.status,
        time: report.time,
        data: null,
      }))

  return (
    <>
      <PageHeader
        title="Admin Dashboard"
        description="Coordinate shelters and verify incoming hazard reports"
        action={
          <Button onClick={() => void loadDatabaseData()}>
            <CheckCircle2 size={17} />Refresh reports
          </Button>
        }
      />

      {actionMessage ? (
        <p className="mb-4 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-300">
          {actionMessage}
        </p>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard title="Active shelters" value="18" detail="14 accepting citizens" icon={Building2} accent="cyan" />
        <DashboardCard
          title="Pending reports"
          value={String(isSupabaseConfigured ? pendingReports.length : mockReports.filter((report) => report.status === 'Pending').length)}
          detail="Awaiting administrator review"
          icon={Clock3}
          accent="amber"
        />
        <DashboardCard
          title="Verified hazards"
          value={String(isSupabaseConfigured ? verifiedHazards.length : mockReports.filter((report) => report.status === 'Verified').length)}
          detail="Active route constraints"
          icon={CheckCircle2}
          accent="emerald"
        />
        <DashboardCard title="Critical alerts" value="3" detail="Immediate action" icon={TriangleAlert} accent="red" />
      </section>

      <article className="mt-6 overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 className="font-semibold text-white">Hazard Report Queue</h2>
          <Button variant="ghost" className="min-h-8 px-3">View all</Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="bg-slate-950/40 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Report</th>
                <th className="px-5 py-3 font-semibold">Location</th>
                <th className="px-5 py-3 font-semibold">Severity</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Received</th>
                <th className="px-5 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {reportRows.map((report) => (
                <tr key={report.id} className="text-sm text-slate-300">
                  <td className="px-5 py-4">
                    <p className="font-medium capitalize text-slate-100">{report.type}</p>
                    <p className="mt-1 text-xs text-slate-500">{report.id}</p>
                  </td>
                  <td className="px-5 py-4">{report.location}</td>
                  <td className="px-5 py-4"><StatusBadge status={report.severity} /></td>
                  <td className="px-5 py-4"><StatusBadge status={report.status} /></td>
                  <td className="px-5 py-4 text-slate-500">{report.time}</td>
                  <td className="px-5 py-4">
                    {report.data ? (
                      <Button
                        variant="secondary"
                        className="min-h-8 px-3 py-1"
                        onClick={() => setSelectedReport(report.data)}
                      >
                        Review
                      </Button>
                    ) : (
                      <StatusBadge status="Mock" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      {selectedReport ? (
        <aside className="mt-6 rounded-xl border border-cyan-500/20 bg-slate-900 p-5">
          <h2 className="font-semibold text-white">Report details</h2>
          {(() => {
            const hazard = Array.isArray(selectedReport.hazards)
              ? selectedReport.hazards[0]
              : selectedReport.hazards
            return (
              <div className="mt-3 grid gap-2 text-sm text-slate-300 sm:grid-cols-2">
                <p><span className="text-slate-500">Location:</span> {selectedReport.location}</p>
                <p><span className="text-slate-500">Road:</span> {selectedReport.road_segment}</p>
                <p><span className="text-slate-500">Category:</span> {hazard?.type}</p>
                <p><span className="text-slate-500">Severity:</span> {hazard?.severity}</p>
                <p className="sm:col-span-2"><span className="text-slate-500">Description:</span> {hazard?.description}</p>
              </div>
            )
          })()}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Button
              variant="danger"
              className="flex-1"
              disabled={processingId !== null}
              onClick={() => void reject(selectedReport.id)}
            >
              <XCircle size={17} />Reject
            </Button>
            <Button
              className="flex-1"
              disabled={processingId !== null}
              onClick={() => void approve(selectedReport.id)}
            >
              <CheckCircle2 size={17} />Approve and activate
            </Button>
          </div>
        </aside>
      ) : null}
    </>
  )
}
