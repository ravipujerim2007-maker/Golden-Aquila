import {
  LayoutDashboard,
  ShieldCheck,
  Siren,
  Building2,
  X,
  Waves,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

interface SidebarProps {
  open: boolean
  onClose: () => void
}

const navigation = [
  { name: 'Citizen Dashboard', to: '/citizen', icon: LayoutDashboard },
  { name: 'Admin Dashboard', to: '/admin', icon: ShieldCheck },
  { name: 'Shelter Management', to: '/shelters', icon: Building2 },
  { name: 'Hazard Reporting', to: '/hazards', icon: Siren },
]

export function Sidebar({ open, onClose }: SidebarProps) {
  return (
    <>
      {open ? (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-slate-950/70 lg:hidden"
          onClick={onClose}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-800 bg-slate-950 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <NavLink to="/citizen" className="flex items-center gap-3" onClick={onClose}>
            <span className="rounded-lg bg-cyan-500 p-2 text-slate-950">
              <Waves size={20} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-white">FloodSafe</p>
              <p className="text-xs text-slate-500">Relief Coordination</p>
            </div>
          </NavLink>
          <button
            type="button"
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 lg:hidden"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Primary navigation">
          {navigation.map(({ name, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-cyan-500/10 text-cyan-300'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
                }`
              }
            >
              <Icon size={19} aria-hidden="true" />
              {name}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="rounded-lg bg-slate-900 p-3">
            <p className="text-xs font-semibold text-slate-300">Emergency operations</p>
            <p className="mt-1 text-xs text-slate-500">System status: operational</p>
          </div>
        </div>
      </aside>
    </>
  )
}
