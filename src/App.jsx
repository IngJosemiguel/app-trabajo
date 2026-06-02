import { useState } from 'react'
import Timer      from './pages/Timer'
import History    from './pages/History'
import Report     from './pages/Report'
import MapMeasure from './pages/MapMeasure'

export default function App() {
  const [page,           setPage]           = useState('timer')
  const [reportData,     setReportData]     = useState(null)
  const [measuredMeters, setMeasuredMeters] = useState(null)
  const [mapGps,         setMapGps]         = useState(null)
  const [mapSavedState,  setMapSavedState]  = useState({ points: [], surcos: 1, center: null, zoom: 18 })

  function navigate(to, data = null) {
    setPage(to)
    if (to === 'report') setReportData(data)
    if (to === 'timer' && data?.meters != null) {
      setMeasuredMeters(data.meters)
      setMapGps(data.gps ?? null)
    }
  }

  function clearMeasure() {
    setMeasuredMeters(null)
    setMapGps(null)
    setMapSavedState({ points: [], surcos: 1, center: null, zoom: 18 })
  }

  return (
    <>
      {page === 'timer'   && (
        <Timer
          onNavigate={navigate}
          measuredMeters={measuredMeters}
          mapGps={mapGps}
          onClearMeasure={clearMeasure}
        />
      )}
      {page === 'history' && <History onNavigate={navigate} />}
      {page === 'report'  && <Report  session={reportData} onNavigate={navigate} />}
      {page === 'map'     && (
        <MapMeasure
          onNavigate={navigate}
          savedState={mapSavedState}
          onSaveState={setMapSavedState}
        />
      )}
    </>
  )
}
