import { useState, useRef } from 'react'
import PropTypes from 'prop-types'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { formatHM } from '../utils/time'
import './StopModal.css'

export default function StopModal({ elapsed, cuartel, autoStopped, measuredMeters, onConfirm, onCancel }) {
  const [meters,     setMeters]     = useState(measuredMeters != null ? String(measuredMeters) : '')
  const [comentario, setComentario] = useState('')
  const overlayRef = useRef(null)
  const cardRef    = useRef(null)

  const hours      = elapsed / 3600
  const metersNum  = meters !== '' ? Number(meters) : null
  const mph        = metersNum != null && metersNum > 0 && hours > 0
    ? (metersNum / hours).toFixed(1)
    : null
  const proj8h     = mph ? Math.round(Number(mph) * 8) : null
  const fromMap    = measuredMeters != null

  useGSAP(() => {
    gsap.fromTo(overlayRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 })
    gsap.fromTo(cardRef.current,
      { y: 60, scale: 0.95, autoAlpha: 0 },
      { y: 0,  scale: 1,    autoAlpha: 1, duration: 0.4, ease: 'power3.out' }
    )
  })

  function handleConfirm() {
    onConfirm(metersNum, comentario.trim() || null)
  }

  return (
    <div className="sm-overlay" ref={overlayRef}>
      <div className="sm-card" ref={cardRef}>

        <div className="sm-icon">{autoStopped ? '🛑' : '✅'}</div>

        <h2 className="sm-title">
          {autoStopped ? '8 horas completadas' : 'Jornada terminada'}
        </h2>

        <div className="sm-summary">
          <div className="sm-row">
            <span>Cuartel</span>
            <strong>{cuartel || '—'}</strong>
          </div>
          <div className="sm-row">
            <span>Tiempo trabajado</span>
            <strong>{formatHM(elapsed)}</strong>
          </div>
        </div>

        <div className="sm-field">
          <label htmlFor="sm-meters" className="sm-label">
            Metros totales trabajados
            {fromMap
              ? <span className="sm-map-tag">📐 Del mapa</span>
              : <span className="sm-optional"> (opcional)</span>
            }
          </label>
          <input
            id="sm-meters"
            className="sm-input"
            type="number"
            inputMode="numeric"
            placeholder="Ej: 1350"
            min="0"
            value={meters}
            onChange={e => setMeters(e.target.value)}
            autoFocus={!fromMap}
          />
        </div>

        {mph && (
          <div className="sm-calc">
            <div className="sm-calc-row">
              <span>Metros / hora (calculado)</span>
              <strong>{mph} m/h</strong>
            </div>
            {proj8h && (
              <div className="sm-calc-row">
                <span>Proyección 8h</span>
                <strong>{proj8h.toLocaleString()} m</strong>
              </div>
            )}
          </div>
        )}

        <div className="sm-field">
          <label htmlFor="sm-comentario" className="sm-label">
            Comentario <span className="sm-optional">(opcional)</span>
          </label>
          <textarea
            id="sm-comentario"
            className="sm-textarea"
            placeholder="Ej: Sequía muy reducida, dificultad para limpiar…"
            maxLength={300}
            value={comentario}
            onChange={e => setComentario(e.target.value)}
          />
        </div>

        <div className="sm-actions">
          {!autoStopped && (
            <button className="sm-btn sm-btn-cancel" onClick={onCancel}>
              Seguir trabajando
            </button>
          )}
          <button className="sm-btn sm-btn-confirm" onClick={handleConfirm}>
            Guardar y ver reporte
          </button>
        </div>

      </div>
    </div>
  )
}

StopModal.propTypes = {
  elapsed:        PropTypes.number.isRequired,
  cuartel:        PropTypes.string,
  autoStopped:    PropTypes.bool,
  measuredMeters: PropTypes.number,
  onConfirm:      PropTypes.func.isRequired,
  onCancel:       PropTypes.func.isRequired,
}
