import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './app/AppLayout'
import { AdminDashboard } from './pages/AdminDashboard'
import { CitizenDashboard } from './pages/CitizenDashboard'
import { HazardReporting } from './pages/HazardReporting'
import { ShelterManagement } from './pages/ShelterManagement'

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Navigate to="/citizen" replace />} />
        <Route path="/citizen" element={<CitizenDashboard />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/shelters" element={<ShelterManagement />} />
        <Route path="/hazards" element={<HazardReporting />} />
        <Route path="*" element={<Navigate to="/citizen" replace />} />
      </Route>
    </Routes>
  )
}

export default App
