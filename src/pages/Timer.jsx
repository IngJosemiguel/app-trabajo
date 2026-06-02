import { useState, useRef, useEffect } from 'react'
import PropTypes from 'prop-types'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useTimer } from '../hooks/useTimer'
import StopModal from '../components/StopModal'
import './Timer.css'

gsap.registerPlugin(useGSAP)

const MAX_SECS  = 8 * 3600
const WARN_SECS = 7.5 * 3600
const CIRCUMF   = 540.35        // 2π × r=86

function pad(n) { return String(n).padStart(2, '0') }

function formatClock(secs) {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = secs % 60
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

function ringOffset(secs) {
  return CIRCUMF * (1 - Math.min(secs / MAX_SECS, 1))
}

function ringClass(isFull, isWarn) {
  if (isFull) return 'ring-full'
  if (isWarn) return 'ring-warn'
  return ''
}

function progressClass(isFull, isWarn) {
  if (isFull) return 'full'
  if (isWarn) return 'warn'
  return ''
}

function hintText(isRunning, paused) {
  if (!isRunning) return 'La jornada se detiene automáticamente a las 8 horas.'
  if (paused)     return 'El tiempo está pausado.'
  return 'Corriendo en segundo plano — cierra la app sin problema.'
}

export default function Timer({ onNavigate, measuredMeters, mapGps, onClearMeasure }) {
  const [cuartel,      setCuartel]      = useState('')
  const [campo,        setCampo]        = useState('')
  const [jiron,        setJiron]        = useState('')
  const [showStop,     setShowStop]     = useState(false)
  const [autoStopped,  setAutoStopped]  = useState(false)
  const [showTimeEdit, setShowTimeEdit] = useState(false)
  const [editH,        setEditH]        = useState('')
  const [editM,        setEditM]        = useState('')
  const [placeName,    setPlaceName]    = useState(null)

  const wrapRef = useRef(null)

  const { session, elapsed, paused, start, stop, togglePause, forceElapsed } = useTimer(
    () => { setAutoStopped(true); setShowStop(true) }
  )

  useGSAP(() => {
    gsap.fromTo(wrapRef.current,
      { autoAlpha: 0, y: 18 },
      { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out' }
    )
  }, { scope: wrapRef })

  const isRunning = !!session
  const pct       = Math.min(elapsed / MAX_SECS, 1)
  const isWarn    = elapsed >= WARN_SECS
  const isFull    = elapsed >= MAX_SECS

  async function handleStart() {
    if (!cuartel.trim()) return
    await start(cuartel.trim(), campo.trim(), jiron.trim())
  }

  function handleStop() {
    setAutoStopped(false)
    setShowStop(true)
  }

  async function handleConfirmStop(totalMeters, comentario) {
    const completed = await stop(totalMeters, mapGps, comentario)
    setShowStop(false)
    setAutoStopped(false)
    onClearMeasure?.()
    if (completed) onNavigate('report', completed)
  }

  function openTimeEdit() {
    setEditH(String(Math.floor(elapsed / 3600)))
    setEditM(String(Math.floor((elapsed % 3600) / 60)))
    setShowTimeEdit(true)
  }

  function confirmTimeEdit() {
    const total = (Number.parseInt(editH) || 0) * 3600 + (Number.parseInt(editM) || 0) * 60
    if (total > 0 && total <= MAX_SECS) forceElapsed(total)
    setShowTimeEdit(false)
  }

  // Geocodificación inversa: convierte lat/lon en nombre legible del lugar
  useEffect(() => {
    let cancelled = false
    async function reverseGeocode() {
      const gps = session?.gps
      if (!gps) { if (!cancelled) setPlaceName(null); return }
      try {
        const r    = await fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${gps.lat}&lon=${gps.lon}&format=json&accept-language=es`,
          { headers: { 'User-Agent': 'WorkApp/1.0' } }
        )
        const data = await r.json()
        if (cancelled) return
        const a     = data.address || {}
        const parts = [
          a.road || a.hamlet || a.village,
          a.county || a.municipality || a.city || a.town,
          a.state,
        ].filter(Boolean)
        setPlaceName(parts.length > 0 ? parts.join(', ') : null)
      } catch {
        if (!cancelled) setPlaceName(null)
      }
    }
    reverseGeocode()
    return () => { cancelled = true }
  }, [session?.gps])

  const dateLabel = new Date().toLocaleDateString('es-ES', {
    weekday: 'short', day: 'numeric', month: 'short',
  })

  return (
    <div className="tm-page" ref={wrapRef}>

      {/* ── Header ── */}
      <header className="tm-header">
        <span className="tm-brand">WorkApp</span>
        <span className="tm-date">{dateLabel}</span>
      </header>

      {/* ── Panel Cuartel + Campo ── */}
      <div className="tm-fields-panel">
        <div className="tm-field-cell">
          <span className="tm-field-label">Cuartel</span>
          <input
            className="tm-field-input"
            placeholder="Nombre del cuartel"
            value={cuartel}
            onChange={e => setCuartel(e.target.value)}
            disabled={isRunning}
          />
        </div>
        <div className="tm-field-divider" aria-hidden="true" />
        <div className="tm-field-cell">
          <span className="tm-field-label">Campo</span>
          <input
            className="tm-field-input"
            placeholder="Opcional"
            value={campo}
            onChange={e => setCampo(e.target.value)}
            disabled={isRunning}
          />
        </div>
        <div className="tm-field-divider" aria-hidden="true" />
        <div className="tm-field-cell">
          <span className="tm-field-label">Jirón</span>
          <input
            className="tm-field-input"
            placeholder="Opcional"
            value={jiron}
            onChange={e => setJiron(e.target.value)}
            disabled={isRunning}
          />
        </div>
      </div>

      {/* ── Anillo + reloj ── */}
      <div className="tm-ring-area">
        <div className={`tm-clock-wrap ${isWarn ? 'tm-warn' : ''}`}>
          <svg className="tm-ring" viewBox="0 0 186 186" aria-hidden="true">
            <circle className="tm-ring-track" cx="93" cy="93" r="86" />
            <circle
              className={`tm-ring-fill ${ringClass(isFull, isWarn)}`}
              cx="93" cy="93" r="86"
              style={{ strokeDashoffset: ringOffset(elapsed) }}
            />
          </svg>

          <div className="tm-clock-inner">
            <span className="tm-clock">{formatClock(elapsed)}</span>

            <div className="tm-clock-sub">
              {isRunning ? (
                <>
                  {paused              && <span className="tm-paused-badge">EN PAUSA</span>}
                  {!paused && isFull   && <span className="tm-stop-badge">8H COMPLETADAS</span>}
                  {!paused && isWarn && !isFull && <span className="tm-warn-badge">⚠ 30 MIN RESTANTES</span>}
                  {!paused && !isWarn  && <span className="tm-running-badge">EN CURSO</span>}
                </>
              ) : (
                <span className="tm-clock-idle">LISTO PARA COMENZAR</span>
              )}
            </div>
          </div>
        </div>

        {/* Botón editar tiempo — a la derecha del anillo */}
        {isRunning && (
          <button
            className="tm-edit-time-btn"
            onClick={openTimeEdit}
            title="Ajustar tiempo"
            aria-label="Editar tiempo"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
        )}
      </div>

      {/* ── Barra de progreso ── */}
      <div className="tm-progress-wrap">
        <div className="tm-progress-track">
          <div
            className={`tm-progress-fill ${progressClass(isFull, isWarn)}`}
            style={{ width: `${pct * 100}%` }}
          />
          <div className="tm-mark tm-mark-730" title="7h 30m" />
          <div className="tm-mark tm-mark-800" title="8h" />
        </div>
        <div className="tm-progress-labels">
          <span>0h</span>
          <span>7h 30m</span>
          <span>8h</span>
        </div>
      </div>

      {/* ── Chip GPS ubicación ── */}
      {isRunning && session?.gps && (
        <a
          className="tm-gps-chip"
          href={`https://www.google.com/maps?q=${session.gps.lat},${session.gps.lon}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ver ubicación en Google Maps"
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
          </svg>
          <span className="tm-gps-text">
            {placeName ?? `${session.gps.lat}, ${session.gps.lon}`}
          </span>
          <span className="tm-gps-acc">±{session.gps.acc}m</span>
        </a>
      )}

      {/* ── Chip medición del mapa ── */}
      {measuredMeters != null && (
        <div className="tm-measured-chip">
          <span className="tm-measured-icon">📐</span>
          <span className="tm-measured-text">{measuredMeters.toLocaleString()} m medidos</span>
          <button
            className="tm-measured-clear"
            onClick={onClearMeasure}
            aria-label="Quitar medición"
          >✕</button>
        </div>
      )}

      {/* ── Botón Medir Campo ── */}
      <button
        className="tm-medir-btn"
        onClick={() => onNavigate('map')}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/>
          <path d="M13 13l6 6"/>
        </svg>
        Medir sequía en el mapa
      </button>

      {/* ── Botones de acción ── */}
      {isRunning ? (
        <div className="tm-actions">
          <button
            className={`tm-btn tm-btn-pause ${paused ? 'resuming' : ''}`}
            onClick={togglePause}
          >
            {paused ? '▶ Reanudar' : '⏸ Pausa'}
          </button>
          <button className="tm-btn tm-btn-stop" onClick={handleStop}>
            Terminar
          </button>
        </div>
      ) : (
        <button
          className="tm-btn tm-btn-start"
          onClick={handleStart}
          disabled={!cuartel.trim()}
        >
          Comenzar jornada
        </button>
      )}

      <p className="tm-hint">{hintText(isRunning, paused)}</p>

      <button className="tm-history-link" onClick={() => onNavigate('history')}>
        Ver historial →
      </button>

      {/* ── Modal: editar tiempo ── */}
      {showTimeEdit && (
        <dialog
          className="tm-timeedit-overlay"
          open
          aria-label="Ajustar tiempo"
          onClose={() => setShowTimeEdit(false)}
        >
          <div className="tm-timeedit-card">
            <p className="tm-timeedit-title">Ajustar tiempo</p>
            <div className="tm-timeedit-inputs">
              <div className="tm-timeedit-field">
                <span className="tm-timeedit-lbl">Horas</span>
                <input
                  className="tm-timeedit-input"
                  type="number"
                  min="0" max="8"
                  value={editH}
                  onChange={e => setEditH(e.target.value)}
                />
              </div>
              <span className="tm-timeedit-sep">:</span>
              <div className="tm-timeedit-field">
                <span className="tm-timeedit-lbl">Minutos</span>
                <input
                  className="tm-timeedit-input"
                  type="number"
                  min="0" max="59"
                  value={editM}
                  onChange={e => setEditM(e.target.value)}
                />
              </div>
            </div>
            <button className="tm-timeedit-confirm" onClick={confirmTimeEdit}>
              Confirmar
            </button>
          </div>
        </dialog>
      )}

      {/* ── Modal: terminar jornada ── */}
      {showStop && (
        <StopModal
          elapsed={elapsed}
          cuartel={session?.cuartel}
          autoStopped={autoStopped}
          measuredMeters={measuredMeters}
          onConfirm={handleConfirmStop}
          onCancel={() => setShowStop(false)}
        />
      )}

    </div>
  )
}

Timer.propTypes = {
  onNavigate:     PropTypes.func.isRequired,
  measuredMeters: PropTypes.number,
  mapGps:         PropTypes.shape({ lat: PropTypes.number, lon: PropTypes.number, acc: PropTypes.number }),
  onClearMeasure: PropTypes.func,
}
