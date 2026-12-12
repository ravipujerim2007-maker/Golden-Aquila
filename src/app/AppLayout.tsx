import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { Sidebar } from '../components/Sidebar'
import { OfflineStatus } from '../components/OfflineStatus'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { readCachedShelterDirectory } from '../offline/offlineDb'

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const isOnline = useOnlineStatus()
  const [synchronizedAt, setSynchronizedAt] = useState<string | null>(null)
  const [cachedData, setCachedData] = useState(false)

  useEffect(() => {
    const loadCacheStatus = () => {
      void readCachedShelterDirectory()
      .then((cache) => {
        setCachedData(cache !== null)
        setSynchronizedAt(cache?.synchronizedAt ?? null)
      })
      .catch(() => {
        setCachedData(false)
        setSynchronizedAt(null)
      })
    }

    loadCacheStatus()
    window.addEventListener('shelter-directory-cached', loadCacheStatus)
    return () => {
      window.removeEventListener('shelter-directory-cached', loadCacheStatus)
    }
  }, [])

  return (
    <div className="flex min-h-screen bg-slate-950">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="min-w-0 flex-1">
        <Navbar onMenuClick={() => setSidebarOpen(true)} />
        <OfflineStatus
          isOnline={isOnline}
          synchronizedAt={synchronizedAt}
          cachedData={cachedData}
        />
        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
