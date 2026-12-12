interface StatusBadgeProps {
  status: string
}

const statusStyles: Record<string, string> = {
  open: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/20',
  available: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/20',
  full: 'bg-amber-500/15 text-amber-300 border-amber-500/20',
  closed: 'bg-slate-500/15 text-slate-300 border-slate-500/20',
  verified: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/20',
  pending: 'bg-amber-500/15 text-amber-300 border-amber-500/20',
  critical: 'bg-red-500/15 text-red-300 border-red-500/20',
  rejected: 'bg-red-500/15 text-red-300 border-red-500/20',
  resolved: 'bg-slate-500/15 text-slate-300 border-slate-500/20',
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = status.toLowerCase()

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${statusStyles[normalized] ?? 'border-slate-700 bg-slate-800 text-slate-300'}`}
    >
      {status}
    </span>
  )
}
