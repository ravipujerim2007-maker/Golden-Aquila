import { Bell, Menu, Search } from 'lucide-react'

interface NavbarProps {
  onMenuClick: () => void
}

export function Navbar({ onMenuClick }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800 bg-slate-950/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Open navigation"
          className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
          onClick={onMenuClick}
        >
          <Menu size={21} />
        </button>
        <div className="hidden items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 sm:flex">
          <Search size={16} className="text-slate-500" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search"
            placeholder="Search shelters or hazards"
            className="w-56 bg-transparent text-sm text-slate-200 outline-none placeholder:text-slate-600"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Notifications"
          className="relative rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
        >
          <Bell size={20} />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-slate-950 bg-red-400" />
        </button>
        <div className="ml-1 flex items-center gap-2 border-l border-slate-800 pl-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-500 text-sm font-bold text-slate-950">
            AR
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-semibold text-slate-200">Alex Rivera</p>
            <p className="text-xs text-slate-500">Operations</p>
          </div>
        </div>
      </div>
    </header>
  )
}
