import { Control, DomEvent } from 'leaflet'
import { useEffect } from 'react'
import { useMap } from 'react-leaflet'

export function MapControls() {
  const map = useMap()

  useEffect(() => {
    const legend = new Control({ position: 'bottomleft' })

    legend.onAdd = () => {
      const element = document.createElement('div')
      element.className =
        'leaflet-control m-2 rounded-lg border border-slate-700 bg-slate-950/95 p-3 text-xs text-slate-200 shadow-lg'
      element.innerHTML = `
        <div style="margin-bottom:8px;font-weight:700">Map legend</div>
        <div style="display:grid;gap:6px">
          <span><i class="legend-dot bg-cyan-400"></i>Shelter</span>
          <span><i class="legend-dot bg-red-500"></i>Critical hazard</span>
          <span><i class="legend-dot bg-yellow-400"></i>Moderate hazard</span>
          <span><i class="legend-dot border-2 border-cyan-400"></i>Safe zone</span>
        </div>
      `
      DomEvent.disableClickPropagation(element)
      return element
    }

    legend.addTo(map)

    return () => {
      legend.remove()
    }
  }, [map])

  return null
}
