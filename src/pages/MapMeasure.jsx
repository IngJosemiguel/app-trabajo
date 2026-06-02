import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './MapMeasure.css'

// Haversine distance entre dos coordenadas GPS (metros)
function haversineMt(lat1, lon1, lat2, lon2) {
  const R  = 6371000
  const φ1 = (lat1 * Math.PI) / 180
  const φ2 = (lat2 * Math.PI) / 180
  const Δφ = ((lat2 - lat1) * Math.PI) / 180
  const Δλ = ((lon2 - lon1) * Math.PI) / 180
  const a  = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function polylineDistance(pts) {
  let d = 0
  for (let i = 1; i < pts.length; i++) {
    d += haversineMt(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])
  }
  return d
}

function parseCoords(text) {
  const m = text.trim().match(/^(-?\d+\.?\d*)[,\s]+(-?\d+\.?\d*)$/)
  if (!m) return null
  const lat = parseFloat(m[1])
  const lon = parseFloat(m[2])
  if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) return { lat, lon }
  return null
}

function ndviDate() {
  const d = new Date()
  d.setDate(d.getDate() - 10)
  return d.toISOString().slice(0, 10)
}

const MB = import.meta.env.VITE_MAPBOX_TOKEN ?? ''

const TILE_LAYERS = {
  satellite: {
    label: '🛰 Satélite',
    url:   'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    maxZoom: 19,
  },
  mapbox: {
    label: '📡 HD',
    url:   `https://api.mapbox.com/styles/v1/mapbox/satellite-v9/tiles/256/{z}/{x}/{y}?access_token=${MB}`,
    maxZoom: 20,
  },
  map: {
    label: '🗺 Mapa',
    url:   'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    maxZoom: 19,
  },
  ndvi: {
    label: '🌱 NDVI',
    url:   `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_NDVI_8Day/default/${ndviDate()}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png`,
    maxZoom: 9,
  },
}

export default function MapMeasure({ onNavigate, savedState, onSaveState }) {
  const mapDivRef      = useRef(null)
  const mapRef         = useRef(null)
  const tileRef        = useRef(null)
  const polyRef        = useRef(null)
  const markersRef     = useRef([])
  const gpsMarkerRef   = useRef(null)
  const capturedGpsRef = useRef(null)
  const layerInitRef   = useRef(false)
  const initStateRef   = useRef(savedState) // captura el estado al montar — estable en el effect

  const [points,        setPoints]        = useState(savedState?.points ?? [])
  const [surcos,        setSurcos]        = useState(savedState?.surcos ?? 1)
  const [layer,         setLayer]         = useState('satellite')
  const [searchQuery,   setSearchQuery]   = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching,     setSearching]     = useState(false)

  const distPorSequia = Math.round(polylineDistance(points))
  const totalMeters   = distPorSequia * surcos

  // Inicializar mapa una sola vez
  useEffect(() => {
    if (mapRef.current) return

    const saved = initStateRef.current
    const initPts    = saved?.points ?? []
    const initCenter = saved?.center ?? null
    const initZoom   = saved?.zoom   ?? 18

    const map = L.map(mapDivRef.current, {
      zoomControl:        true,
      attributionControl: false,
      tap:                false,
    })

    const tile = L.tileLayer(TILE_LAYERS.satellite.url, { maxZoom: 19 }).addTo(map)
    tileRef.current = tile

    const poly = L.polyline([], {
      color:     '#E8914A',
      weight:    4,
      dashArray: '8 6',
      opacity:   0.9,
    }).addTo(map)
    polyRef.current = poly

    // Restaurar puntos guardados
    if (initPts.length > 0) {
      poly.setLatLngs(initPts)
      initPts.forEach(pt => {
        const marker = L.circleMarker(pt, {
          radius: 5, color: '#E8914A', fillColor: '#1A1916', fillOpacity: 1, weight: 2,
        }).addTo(map)
        markersRef.current.push(marker)
      })
    }

    // Vista inicial: centro guardado > GPS > default Chile
    if (initCenter) {
      map.setView(initCenter, initZoom)
    } else {
      map.setView([-33.45, -70.65], 14)
    }

    // GPS: siempre muestra el marcador verde; solo centra si no hay puntos guardados
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => {
          const { latitude: lat, longitude: lon, accuracy: acc } = pos.coords
          capturedGpsRef.current = {
            lat: +lat.toFixed(6),
            lon: +lon.toFixed(6),
            acc: Math.round(acc),
          }
          if (initPts.length === 0 && !initCenter) {
            map.setView([lat, lon], 18)
          }
          if (gpsMarkerRef.current) gpsMarkerRef.current.remove()
          gpsMarkerRef.current = L.circleMarker([lat, lon], {
            radius: 8, color: '#4ADE80', fillColor: '#4ADE80', fillOpacity: 0.9, weight: 2,
          }).bindTooltip('Tu posición', { permanent: false }).addTo(map)
        },
        null,
        { timeout: 7000, enableHighAccuracy: true }
      )
    }

    // Agregar punto al hacer tap/click
    map.on('click', e => {
      const pt = [e.latlng.lat, e.latlng.lng]
      setPoints(prev => {
        const next = [...prev, pt]
        polyRef.current.setLatLngs(next)
        const marker = L.circleMarker(pt, {
          radius: 5, color: '#E8914A', fillColor: '#1A1916', fillOpacity: 1, weight: 2,
        }).addTo(map)
        markersRef.current.push(marker)
        return next
      })
    })

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current     = null
      tileRef.current    = null
      polyRef.current    = null
      markersRef.current = []
    }
  }, [])

  // Sincronizar puntos y sequías hacia App.jsx cada vez que cambian
  useEffect(() => {
    if (!onSaveState || !mapRef.current) return
    const c = mapRef.current.getCenter()
    const z = mapRef.current.getZoom()
    onSaveState({ points, surcos, center: [c.lat, c.lng], zoom: z })
  // onSaveState es estable (setMapSavedState); mapRef es un ref — no necesitan estar en deps
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, surcos])

  // Cambiar capa base (se salta el primer montaje — ya está cargada por el init-effect)
  useEffect(() => {
    if (!layerInitRef.current) { layerInitRef.current = true; return }
    if (!mapRef.current || !tileRef.current) return
    tileRef.current.remove()
    const cfg  = TILE_LAYERS[layer]
    const tile = L.tileLayer(cfg.url, { maxZoom: cfg.maxZoom }).addTo(mapRef.current)
    tileRef.current = tile
    if (cfg.maxZoom < mapRef.current.getZoom()) {
      mapRef.current.setZoom(cfg.maxZoom)
    }
  }, [layer])

  async function handleSearch() {
    const q = searchQuery.trim()
    if (!q || !mapRef.current) return

    const coords = parseCoords(q)
    if (coords) {
      mapRef.current.setView([coords.lat, coords.lon], 18)
      setSearchResults([])
      return
    }

    setSearching(true)
    try {
      const res  = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=4&accept-language=es`,
        { headers: { 'User-Agent': 'WorkApp/1.0' } }
      )
      const data = await res.json()
      setSearchResults(data.slice(0, 4))
    } catch { /* sin conexión — silencio */ }
    finally { setSearching(false) }
  }

  function handleSelectResult(r) {
    if (!mapRef.current) return
    mapRef.current.setView([parseFloat(r.lat), parseFloat(r.lon)], 17)
    setSearchResults([])
    setSearchQuery(r.display_name.split(',')[0].trim())
  }

  function handleUndo() {
    setPoints(prev => {
      if (prev.length === 0) return prev
      const next = prev.slice(0, -1)
      polyRef.current?.setLatLngs(next)
      const last = markersRef.current.pop()
      last?.remove()
      return next
    })
  }

  function handleClear() {
    setPoints([])
    polyRef.current?.setLatLngs([])
    markersRef.current.forEach(m => m.remove())
    markersRef.current = []
  }

  function saveView() {
    if (!onSaveState || !mapRef.current) return
    const c = mapRef.current.getCenter()
    const z = mapRef.current.getZoom()
    onSaveState(prev => ({ ...prev, center: [c.lat, c.lng], zoom: z }))
  }

  function handleConfirm() {
    saveView()
    // Coordenadas del primer punto marcado en el mapa (ubicación exacta del trabajo)
    const mapPointGps = points.length > 0
      ? { lat: +points[0][0].toFixed(6), lon: +points[0][1].toFixed(6), acc: null }
      : capturedGpsRef.current
    onNavigate('timer', { meters: totalMeters, gps: mapPointGps })
  }

  function handleCancel() {
    saveView()
    onNavigate('timer')
  }

  return (
    <div className="mm-page">

      {/* Header */}
      <header className="mm-header">
        <button className="mm-back" onClick={handleCancel}>← Volver</button>
        <h1 className="mm-title">Medir Sequía</h1>
        <div className="mm-header-end" />
      </header>

      {/* Selector de capa */}
      <div className="mm-layer-bar">
        {Object.entries(TILE_LAYERS).map(([key, cfg]) => (
          <button
            key={key}
            className={`mm-layer-btn ${layer === key ? 'active' : ''}`}
            onClick={() => setLayer(key)}
          >
            {cfg.label}
          </button>
        ))}
      </div>

      {/* Barra de búsqueda */}
      <div className="mm-search-wrap">
        <input
          className="mm-search-input"
          type="text"
          placeholder="Buscar lugar o pegar coordenadas…"
          value={searchQuery}
          onChange={e => { setSearchQuery(e.target.value); if (!e.target.value) setSearchResults([]) }}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
        />
        <button className="mm-search-btn" onClick={handleSearch} disabled={searching}>
          {searching ? '…' : '🔍'}
        </button>
      </div>

      {searchResults.length > 0 && (
        <div className="mm-search-results">
          {searchResults.map((r, i) => (
            <button key={i} className="mm-search-result" onClick={() => handleSelectResult(r)}>
              <span className="mm-result-name">{r.display_name.split(',').slice(0, 2).join(', ')}</span>
              <span className="mm-result-type">{r.type}</span>
            </button>
          ))}
          <button className="mm-search-close" onClick={() => setSearchResults([])}>✕ Cerrar</button>
        </div>
      )}

      {layer === 'ndvi' && (
        <div className="mm-ndvi-hint">
          Rojo/amarillo = vegetación escasa o sequía · Verde = vegetación densa
        </div>
      )}

      {/* Instrucción sobre el mapa */}
      <div className="mm-map-hint">
        Tocá el mapa para trazar el largo de una sequía
      </div>

      {/* Mapa */}
      <div ref={mapDivRef} className="mm-map" />

      {/* Panel inferior */}
      <div className="mm-panel">

        <div className="mm-metrics">
          <div className="mm-metric">
            <span className="mm-metric-val">
              {distPorSequia > 0 ? `${distPorSequia} m` : '—'}
            </span>
            <span className="mm-metric-lbl">por sequía</span>
          </div>

          <div className="mm-metric-sep">×</div>

          <div className="mm-metric mm-surcos">
            <div className="mm-surcos-ctrl">
              <button
                className="mm-surcos-btn"
                onClick={() => setSurcos(s => Math.max(1, s - 1))}
                aria-label="Menos sequías"
              >−</button>
              <input
                className="mm-surcos-input"
                type="number"
                inputMode="numeric"
                min="1"
                value={surcos}
                onChange={e => setSurcos(Math.max(1, Number(e.target.value) || 1))}
                aria-label="Cantidad de sequías"
              />
              <button
                className="mm-surcos-btn"
                onClick={() => setSurcos(s => s + 1)}
                aria-label="Más sequías"
              >+</button>
            </div>
            <span className="mm-metric-lbl">sequías</span>
          </div>

          <div className="mm-metric-sep">=</div>

          <div className="mm-metric mm-total">
            <span className="mm-metric-val mm-total-val">
              {totalMeters > 0 ? `${totalMeters.toLocaleString()} m` : '—'}
            </span>
            <span className="mm-metric-lbl">total</span>
          </div>
        </div>

        <div className="mm-actions-row">
          <button
            className="mm-ctrl-btn"
            onClick={handleUndo}
            disabled={points.length === 0}
          >
            ↩ Deshacer
          </button>
          <button
            className="mm-ctrl-btn"
            onClick={handleClear}
            disabled={points.length === 0}
          >
            🗑 Limpiar
          </button>
        </div>

        <button
          className="mm-confirm-btn"
          onClick={handleConfirm}
          disabled={totalMeters === 0}
        >
          {totalMeters > 0
            ? `Usar ${totalMeters.toLocaleString()} m`
            : 'Traza un recorrido primero'}
        </button>

      </div>
    </div>
  )
}

MapMeasure.propTypes = {
  onNavigate:  PropTypes.func.isRequired,
  savedState:  PropTypes.shape({
    points: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.number)),
    surcos: PropTypes.number,
    center: PropTypes.arrayOf(PropTypes.number),
    zoom:   PropTypes.number,
  }),
  onSaveState: PropTypes.func,
}
