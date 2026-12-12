import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface DashboardCardProps {
  title: string
  value: string
  detail?: string
  icon: LucideIcon
  accent?: 'cyan' | 'emerald' | 'amber' | 'red'
  children?: ReactNode
}

const accentClasses = {
  cyan: 'bg-cyan-500/10 text-cyan-300',
  emerald: 'bg-emerald-500/10 text-emerald-300',
  amber: 'bg-amber-500/10 text-amber-300',
  red: 'bg-red-500/10 text-red-300',
}

export function DashboardCard({
  title,
  value,
  detail,
  icon: Icon,
  accent = 'cyan',
  children,
}: DashboardCardProps) {
  return (
    <article className="rounded-xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-400">{title}</p>
          <p className="mt-2 text-2xl font-bold text-white">{value}</p>
          {detail ? <p className="mt-1 text-xs text-slate-500">{detail}</p> : null}
        </div>
        <div className={`rounded-lg p-2.5 ${accentClasses[accent]}`}>
          <Icon size={20} aria-hidden="true" />
        </div>
      </div>
      {children ? <div className="mt-4">{children}</div> : null}
    </article>
  )
}
