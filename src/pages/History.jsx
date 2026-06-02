import { useState, useEffect, useRef, useCallback } from 'react'
import PropTypes from 'prop-types'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import {
  getAllSessions, moveToTrash,
  getTrashSessions, restoreSession, permanentDelete, purgeOldTrash,
} from '../db/index'
import { formatHM, formatTime } from '../utils/time'
import { exportAllXLSX } from '../utils/export'
import './History.css'

/* ── Íconos SVG ──────────────────────────────────────────────────────────── */
function IconTrash() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  )
}

function IconRestore() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  )
}

/* ── Helpers ─────────────────────────────────────────────────────────────── */
function barClass(mph) {
  if (!mph)      return 'bar-none'
  if (mph >= 60) return 'bar-high'
  if (mph >= 35) return 'bar-mid'
  return 'bar-low'
}

function cardAccent(mph) {
  if (!mph)      return ''
  if (mph >= 60) return 'card-high'
  if (mph >= 35) return 'card-mid'
  return 'card-low'
}

function daysLeft(deletedAt) {
  const elapsed = (Date.now() - deletedAt) / (1000 * 60 * 60 * 24)
  return Math.max(0, Math.ceil(15 - elapsed))
}

/* ── Gráfico de productividad ────────────────────────────────────────────── */
function ProductivityChart({ sessions }) {
  if (sessions.length < 2) return null
  const last   = sessions.slice(-10)
  const maxMph = Math.max(...last.map(s => s.metersPerHour || 0), 1)

  return (
    <div className="hs-chart">
      <p className="hs-chart-title">Metros/hora — últimas {last.length} jornadas</p>
      <div className="hs-chart-bars">
        {last.map((s, i) => {
          const pct   = s.metersPerHour ? Math.round((s.metersPerHour / maxMph) * 100) : 0
          const cls   = barClass(s.metersPerHour)
          const label = s.date?.split('/').slice(0, 2).join('/') || `#${i + 1}`
          return (
            <div key={s.id} className="hs-bar-col">
              <span className="hs-bar-val">{s.metersPerHour ?? '—'}</span>
              <div className="hs-bar-track">
                <div className={`hs-bar-fill ${cls}`} style={{ height: `${pct}%` }} />
              </div>
              <span className="hs-bar-lbl">{label}</span>
            </div>
          )
        })}
      </div>
      <div className="hs-chart-legend">
        <span className="leg-high">≥60 m/h</span>
        <span className="leg-mid">35–59</span>
        <span className="leg-low">&lt;35</span>
      </div>
    </div>
  )
}
ProductivityChart.propTypes = {
  sessions: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.number, metersPerHour: PropTypes.number, date: PropTypes.string,
  })).isRequired,
}

/* ── Componente principal ────────────────────────────────────────────────── */
export default function History({ onNavigate }) {
  const [sessions,    setSessions]    = useState([])
  const [trash,       setTrash]       = useState([])
  const [loading,     setLoading]     = useState(true)
  const [view,        setView]        = useState('list')       // 'list' | 'trash'
  const [selectMode,  setSelectMode]  = useState(false)
  const [selected,    setSelected]    = useState(new Set())
  const wrapRef = useRef(null)

  useGSAP(() => {
    gsap.fromTo(wrapRef.current,
      { autoAlpha: 0, y: 20 },
      { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out' }
    )
  }, { scope: wrapRef })

  const loadData = useCallback(async () => {
    await purgeOldTrash()
    const [all, trashItems] = await Promise.all([getAllSessions(), getTrashSessions()])
    setSessions(all.filter(s => s.status !== 'active' && s.status !== 'trash'))
    setTrash(trashItems)
    setLoading(false)
  }, [])

  useEffect(() => {
    async function init() { await loadData() }
    init()
  // loadData es estable (useCallback con deps vacías) — efecto de solo-montaje intencional
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ── Selección ── */
  function toggleSelect(id) {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  function selectAll() {
    setSelected(new Set(sessions.map(s => s.id)))
  }

  function cancelSelect() {
    setSelectMode(false)
    setSelected(new Set())
  }

  async function handleTrashSelected() {
    await Promise.all([...selected].map(id => moveToTrash(id)))
    cancelSelect()
    loadData()
  }

  /* ── Papelera ── */
  async function handleRestore(id) {
    await restoreSession(id)
    loadData()
  }

  async function handlePermanentDelete(id) {
    if (!confirm('¿Eliminar permanentemente? No se puede recuperar.')) return
    await permanentDelete(id)
    loadData()
  }

  async function handleEmptyTrash() {
    if (!confirm(`¿Vaciar papelera? Se eliminarán ${trash.length} registro(s).`)) return
    await Promise.all(trash.map(s => permanentDelete(s.id)))
    loadData()
  }

  /* ── Cálculos ── */
  const plural        = selected.size === 1 ? '' : 's'
  const selectionLabel = selected.size > 0 ? `${selected.size} seleccionado${plural}` : 'Seleccionar'
  const totalHours  = sessions.reduce((a, s) => a + (s.totalSeconds || 0), 0) / 3600
  const totalMeters = sessions.reduce((a, s) => a + (s.meters || 0), 0)
  const mphList     = sessions.filter(s => s.metersPerHour)
  const avgMph      = mphList.length > 0
    ? (mphList.reduce((a, s) => a + s.metersPerHour, 0) / mphList.length).toFixed(1)
    : null

  /* ── Render ── */
  return (
    <div className="hs-page" ref={wrapRef}>

      {/* ── Header ── */}
      <header className="hs-header">
        {selectMode ? (
          <>
            <button className="hs-back" onClick={cancelSelect}>Cancelar</button>
            <span className="hs-title">
              {selectionLabel}
            </span>
            <button className="hs-select-all" onClick={selectAll}>Todo</button>
          </>
        ) : (
          <>
            <button className="hs-back" onClick={() => onNavigate('timer')}>← Volver</button>
            <h1 className="hs-title">{view === 'trash' ? 'Papelera' : 'Historial'}</h1>
            <div className="hs-header-actions">
              {view === 'list' && sessions.length > 0 && (
                <>
                  <button className="hs-icon-btn" onClick={() => setSelectMode(true)} title="Seleccionar">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="4" height="4" rx="1"/><line x1="9" y1="7" x2="21" y2="7"/><rect x="3" y="12" width="4" height="4" rx="1"/><line x1="9" y1="14" x2="21" y2="14"/><rect x="3" y="19" width="4" height="4" rx="1"/><line x1="9" y1="21" x2="21" y2="21"/></svg>
                  </button>
                  <button className="hs-export-all" onClick={() => exportAllXLSX(sessions)}>Excel ↓</button>
                </>
              )}
              <button
                className={`hs-trash-tab ${view === 'trash' ? 'active' : ''}`}
                onClick={() => setView(v => v === 'trash' ? 'list' : 'trash')}
                title="Papelera"
              >
                <IconTrash />
                {trash.length > 0 && <span className="hs-trash-badge">{trash.length}</span>}
              </button>
            </div>
          </>
        )}
      </header>

      {/* ── Vista: LISTA ── */}
      {view === 'list' && (
        <>
          {sessions.length > 0 && (
            <div className="hs-summary">
              <div className="hs-stat">
                <span className="hs-stat-val">{sessions.length}</span>
                <span className="hs-stat-lbl">Jornadas</span>
              </div>
              <div className="hs-stat">
                <span className="hs-stat-val">{totalHours.toFixed(1)}h</span>
                <span className="hs-stat-lbl">Total horas</span>
              </div>
              <div className="hs-stat">
                <span className="hs-stat-val">{totalMeters.toLocaleString()}</span>
                <span className="hs-stat-lbl">Total metros</span>
              </div>
              {avgMph && (
                <div className="hs-stat">
                  <span className="hs-stat-val">{avgMph}</span>
                  <span className="hs-stat-lbl">m/h prom.</span>
                </div>
              )}
            </div>
          )}

          <ProductivityChart sessions={sessions} />

          {loading && <p className="hs-loading">Cargando...</p>}

          {!loading && sessions.length === 0 && (
            <div className="hs-empty">
              <p>📋 Aún no hay jornadas registradas.</p>
              <p>Comienza tu primera jornada en la pantalla principal.</p>
            </div>
          )}

          <div className="hs-list">
            {sessions.map(s => {
              const isSel = selected.has(s.id)
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`hs-card ${cardAccent(s.metersPerHour)} ${isSel ? 'selected' : ''}`}
                  onClick={() => selectMode ? toggleSelect(s.id) : onNavigate('report', s)}
                >
                  {/* Checkbox de selección */}
                  {selectMode && (
                    <span className={`hs-checkbox ${isSel ? 'checked' : ''}`} aria-hidden="true">
                      {isSel && (
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#0F0E0C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="2 6 5 9 10 3" />
                        </svg>
                      )}
                    </span>
                  )}

                  <div className="hs-card-body">
                    <div className="hs-card-top">
                      <div>
                        <p className="hs-card-date">{s.date}{s.campo ? ` · ${s.campo}` : ''}{s.jiron ? ` · ${s.jiron}` : ''}</p>
                        <p className="hs-card-cuartel">{s.cuartel}</p>
                      </div>
                      <div className="hs-card-hours">
                        {s.totalSeconds ? formatHM(s.totalSeconds) : '—'}
                      </div>
                    </div>
                    <div className="hs-card-bottom">
                      <span>{formatTime(s.startTime)} → {formatTime(s.endTime)}</span>
                      {s.meters && (
                        <span className="hs-card-meters">{s.meters} m · {s.metersPerHour} m/h</span>
                      )}
                    </div>
                    {s.gps && <span className="hs-card-gps">📍 GPS</span>}
                  </div>
                </button>
              )
            })}
          </div>
        </>
      )}

      {/* ── Vista: PAPELERA ── */}
      {view === 'trash' && (
        <div className="hs-trash-view">
          <p className="hs-trash-info">
            Los registros se eliminan automáticamente a los 15 días.
          </p>

          {trash.length === 0 && (
            <div className="hs-empty">
              <p>🗑 La papelera está vacía.</p>
            </div>
          )}

          {trash.length > 0 && (
            <button className="hs-empty-trash-btn" onClick={handleEmptyTrash}>
              Vaciar papelera ({trash.length})
            </button>
          )}

          <div className="hs-list">
            {trash.map(s => {
              const days = daysLeft(s.deletedAt)
              return (
                <div key={s.id} className="hs-card hs-trash-card">
                  <div className="hs-card-body">
                    <div className="hs-card-top">
                      <div>
                        <p className="hs-card-date">{s.date}{s.campo ? ` · ${s.campo}` : ''}{s.jiron ? ` · ${s.jiron}` : ''}</p>
                        <p className="hs-card-cuartel">{s.cuartel}</p>
                      </div>
                      <div className="hs-card-hours">
                        {s.totalSeconds ? formatHM(s.totalSeconds) : '—'}
                      </div>
                    </div>
                    <div className="hs-card-bottom">
                      <span>{formatTime(s.startTime)} → {formatTime(s.endTime)}</span>
                    </div>
                    <div className="hs-trash-actions">
                      <span className="hs-days-left">{days}d restantes</span>
                      <button className="hs-restore-btn" onClick={() => handleRestore(s.id)}>
                        <IconRestore /> Restaurar
                      </button>
                      <button className="hs-perm-delete-btn" onClick={() => handlePermanentDelete(s.id)}>
                        <IconTrash /> Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Barra de acción flotante (modo selección) ── */}
      {selectMode && selected.size > 0 && (
        <div className="hs-action-bar">
          <button className="hs-action-trash" onClick={handleTrashSelected}>
            <IconTrash />
            Mover a papelera ({selected.size})
          </button>
        </div>
      )}

    </div>
  )
}

History.propTypes = {
  onNavigate: PropTypes.func.isRequired,
}
