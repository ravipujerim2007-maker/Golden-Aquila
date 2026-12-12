import { CloudOff, Wifi } from 'lucide-react'

interface OfflineStatusProps {
  isOnline: boolean
  synchronizedAt: string | null
  cachedData: boolean
}

export function OfflineStatus({
  isOnline,
  synchronizedAt,
  cachedData,
}: OfflineStatusProps) {
  return (
    <div
      className={`mx-4 mt-3 flex flex-col gap-1 rounded-lg border px-4 py-3 text-sm sm:mx-6 lg:mx-8 ${
        isOnline
          ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-200'
          : 'border-amber-500/20 bg-amber-500/10 text-amber-200'
      }`}
      role="status"
    >
      <div className="flex items-center gap-2 font-semibold">
        {isOnline ? <Wifi size={16} /> : <CloudOff size={16} />}
        {isOnline ? 'Online' : 'Offline mode'}
      </div>
      {cachedData ? (
        <p className="text-xs opacity-80">
          Cached shelter data
          {synchronizedAt
            ? ` from ${new Date(synchronizedAt).toLocaleString()}`
            : ''}
          . It may be outdated and must not be treated as live availability.
        </p>
      ) : null}
    </div>
  )
}
