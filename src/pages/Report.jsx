import { useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { QRCodeSVG } from 'qrcode.react'
import { formatHM, formatTime } from '../utils/time'
import { exportSessionXLSX, exportSessionPDF, shareSession, copyToClipboard } from '../utils/export'
import './Report.css'

function buildQRText(session) {
  const proj = session.metersPerHour ? Math.round(session.metersPerHour * 8) : null
  const id   = session.id ?? session.dbId ?? ''
  return [
    `WorkApp — Jornada #${id}`,
    `Fecha: ${session.date}`,
    `Inicio: ${new Date(session.startTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`,
    session.endTime
      ? `Fin: ${new Date(session.endTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`
      : '',
    session.campo        ? `Campo: ${session.campo}`             : '',
    session.jiron        ? `Jirón: ${session.jiron}`            : '',
    `Cuartel: ${session.cuartel}`,
    `Tiempo: ${session.totalSeconds ? formatHM(session.totalSeconds) : '—'}`,
    session.meters       ? `Metros: ${session.meters} m`         : '',
    session.metersPerHour ? `m/h: ${session.metersPerHour}`      : '',
    proj                 ? `Proy. 8h: ${proj} m`                 : '',
    session.gps          ? `GPS: ${session.gps.lat}, ${session.gps.lon}` : '',
    session.comentario   ? `Nota: ${session.comentario}`                 : '',
  ].filter(Boolean).join('\n')
}

const sessionShape = PropTypes.shape({
  id:            PropTypes.number,
  dbId:          PropTypes.number,
  date:          PropTypes.string,
  campo:         PropTypes.string,
  jiron:         PropTypes.string,
  cuartel:       PropTypes.string,
  comentario:    PropTypes.string,
  startTime:     PropTypes.number,
  endTime:       PropTypes.number,
  status:        PropTypes.string,
  totalSeconds:  PropTypes.number,
  meters:        PropTypes.number,
  metersPerHour: PropTypes.number,
  pauses:        PropTypes.arrayOf(PropTypes.shape({
    start: PropTypes.number,
    end:   PropTypes.number,
  })),
  gps: PropTypes.shape({
    lat: PropTypes.number,
    lon: PropTypes.number,
    acc: PropTypes.number,
  }),
})

export default function Report({ session, onNavigate }) {
  const [copied, setCopied] = useState(false)
  const wrapRef = useRef(null)

  useGSAP(() => {
    gsap.fromTo(wrapRef.current,
      { autoAlpha: 0, y: 24 },
      { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power3.out' }
    )
    gsap.fromTo('.rp-stat',
      { y: 16, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.08, ease: 'power3.out', delay: 0.2 }
    )
  }, { scope: wrapRef })

  if (!session) return (
    <div className="rp-page rp-empty" ref={wrapRef}>
      <p>No hay reporte disponible.</p>
      <button onClick={() => onNavigate('timer')}>Volver al inicio</button>
    </div>
  )

  async function handleCopy() {
    await copyToClipboard(session)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  async function handleShare() {
    await shareSession(session)
  }

  const mapsUrl = session.gps
    ? `https://www.google.com/maps?q=${session.gps.lat},${session.gps.lon}`
    : null

  return (
    <div className="rp-page" ref={wrapRef}>
      <header className="rp-header">
        <button className="rp-back" onClick={() => onNavigate('timer')}>← Inicio</button>
        <h1 className="rp-title">Reporte</h1>
        <button className="rp-history-btn" onClick={() => onNavigate('history')}>Historial</button>
      </header>

      {/* ── Info de la jornada ── */}
      <div className="rp-info">
        <p className="rp-date">{session.date}</p>
        {session.campo && <p className="rp-campo">🌿 {session.campo}{session.jiron ? ` · ${session.jiron}` : ''}</p>}
        {session.comentario && <p className="rp-comentario">💬 {session.comentario}</p>}
        <p className="rp-cuartel">{session.cuartel}</p>
        <p className="rp-time-range">
          {formatTime(session.startTime)} → {formatTime(session.endTime)}
          {session.status === 'auto-stopped' && <span className="rp-badge">Auto-detenida</span>}
        </p>
        {/* Mapa de ubicación GPS */}
        {session.gps && (
          <div className="rp-map-block">
            <iframe
              className="rp-map-frame"
              title="Ubicación de la jornada"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${session.gps.lon - 0.003},${session.gps.lat - 0.003},${session.gps.lon + 0.003},${session.gps.lat + 0.003}&layer=mapnik&marker=${session.gps.lat},${session.gps.lon}`}
              loading="lazy"
            />
            <div className="rp-map-footer">
              <span className="rp-map-coords">
                📍 {session.gps.lat}, {session.gps.lon}
                {session.gps.acc != null && <span className="rp-map-acc"> ±{session.gps.acc}m</span>}
              </span>
              <a
                className="rp-map-link"
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Ver en Google Maps →
              </a>
            </div>
          </div>
        )}
      </div>

      {/* ── Stats principales ── */}
      <div className="rp-stats">
        <div className="rp-stat rp-stat-main">
          <span className="rp-stat-val">{session.totalSeconds ? formatHM(session.totalSeconds) : '—'}</span>
          <span className="rp-stat-lbl">Tiempo trabajado</span>
        </div>

        <div className="rp-stat">
          <span className="rp-stat-val">{session.meters ? session.meters.toLocaleString() : '—'}</span>
          <span className="rp-stat-lbl">Metros totales</span>
        </div>

        <div className="rp-stat">
          <span className="rp-stat-val">{session.metersPerHour ?? '—'}</span>
          <span className="rp-stat-lbl">Metros / hora</span>
        </div>

        {session.metersPerHour && (
          <div className="rp-stat rp-stat-proj">
            <span className="rp-stat-val">{(session.metersPerHour * 8).toFixed(0)}</span>
            <span className="rp-stat-lbl">Proyección 8h (metros)</span>
          </div>
        )}
      </div>

      {/* ── Pausas ── */}
      {session.pauses?.length > 0 && (
        <div className="rp-pauses">
          <p className="rp-pauses-title">Pausas ({session.pauses.length})</p>
          {session.pauses.map((p, i) => {
            const dur = p.end ? Math.floor((p.end - p.start) / 60) : null
            return (
              <div key={p.start} className="rp-pause-row">
                <span>Pausa {i + 1}: {formatTime(p.start)} → {formatTime(p.end)}</span>
                <span>{dur === null ? 'activa' : `${dur} min`}</span>
              </div>
            )
          })}
        </div>
      )}

      {/* ── QR del reporte ── */}
      <div className="rp-qr-wrap">
        <p className="rp-export-title">Código QR del reporte</p>
        <div className="rp-qr-card">
          <QRCodeSVG
            value={buildQRText(session)}
            size={160}
            bgColor="#F5F2ED"
            fgColor="#0F0E0C"
            level="M"
          />
          <p className="rp-qr-hint">Escanea para ver el resumen de la jornada</p>
        </div>
      </div>

      {/* ── Botones de exportación ── */}
      <div className="rp-export">
        <p className="rp-export-title">Exportar reporte</p>

        <button className="rp-btn rp-btn-share" onClick={handleShare}>
          📤 Compartir (WhatsApp, Gmail…)
        </button>

        <div className="rp-btn-row">
          <button className="rp-btn rp-btn-excel" onClick={() => exportSessionXLSX(session)}>
            📊 Excel
          </button>
          <button className="rp-btn rp-btn-pdf" onClick={() => exportSessionPDF(session)}>
            📄 PDF
          </button>
        </div>

        <button className="rp-btn rp-btn-copy" onClick={handleCopy}>
          {copied ? '✅ Copiado en portapapeles' : '📋 Copiar resumen (texto)'}
        </button>
      </div>

    </div>
  )
}

Report.propTypes = {
  session:    sessionShape,
  onNavigate: PropTypes.func.isRequired,
}
