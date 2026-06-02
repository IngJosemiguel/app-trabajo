import ExcelJS from 'exceljs'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatHM, formatTime } from './time'

// ── Construir filas de datos para una sesión ──────────────────────────────
function buildRow(s) {
  const h = s.totalSeconds ? (s.totalSeconds / 3600).toFixed(2) : '—'
  const gpsStr = s.gps
    ? `${s.gps.lat}, ${s.gps.lon}${s.gps.acc != null ? ` (±${s.gps.acc}m)` : ''}`
    : '—'
  return {
    Fecha:             s.date ?? '—',
    Campo:             s.campo ?? '—',
    Jirón:             s.jiron ?? '—',
    Cuartel:           s.cuartel ?? '—',
    Inicio:            formatTime(s.startTime),
    Fin:               formatTime(s.endTime),
    'Horas totales':   s.totalSeconds ? formatHM(s.totalSeconds) : '—',
    'Horas (decimal)': h,
    Metros:            s.meters ?? '—',
    'Metros/hora':     s.metersPerHour ?? '—',
    GPS:               gpsStr,
    Estado:            s.status === 'auto-stopped' ? 'Auto-detenida' : 'Completada',
    Comentario:        s.comentario ?? '—',
  }
}

function triggerDownload(buffer, fileName) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const a   = document.createElement('a')
  a.href     = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
}

// ── Excel — una sesión ────────────────────────────────────────────────────
export async function exportSessionXLSX(session) {
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Reporte')

  ws.columns = [
    { header: 'Campo', key: 'campo', width: 22 },
    { header: 'Valor', key: 'valor', width: 28 },
  ]
  ws.getRow(1).font = { bold: true }

  const row = buildRow(session)
  Object.entries(row).forEach(([k, v]) => ws.addRow({ campo: k, valor: String(v) }))

  const buffer   = await wb.xlsx.writeBuffer()
  const fileName = `Jornada_${session.date ?? 'sin-fecha'}_${session.cuartel ?? 'cuartel'}.xlsx`
  triggerDownload(buffer, fileName)
  return fileName
}

// ── Excel — múltiples sesiones (historial completo) ───────────────────────
export async function exportAllXLSX(sessions) {
  const wb   = new ExcelJS.Workbook()
  const ws   = wb.addWorksheet('Historial')
  const rows = sessions.map(buildRow)
  const keys = Object.keys(rows[0] || {})

  ws.columns = keys.map(k => ({ header: k, key: k, width: 18 }))
  ws.getRow(1).font = { bold: true }
  rows.forEach(r => ws.addRow(r))

  const buffer   = await wb.xlsx.writeBuffer()
  const fileName = `Historial_${new Date().toLocaleDateString('es-ES').replaceAll('/', '-')}.xlsx`
  triggerDownload(buffer, fileName)
  return fileName
}

// ── PDF — una sesión ──────────────────────────────────────────────────────
export function exportSessionPDF(session) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  // Encabezado
  doc.setFillColor(232, 145, 74)    // color acento de la app
  doc.rect(0, 0, 210, 22, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('WorkApp — Reporte de Jornada', 14, 14)

  doc.setTextColor(40, 40, 40)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(`Generado: ${new Date().toLocaleString('es-ES')}`, 14, 30)

  // Tabla de datos
  const row  = buildRow(session)
  const body = Object.entries(row).map(([k, v]) => [k, String(v)])

  autoTable(doc, {
    startY: 36,
    head: [['Campo', 'Valor']],
    body,
    styles:     { fontSize: 11, cellPadding: 4 },
    headStyles: { fillColor: [232, 145, 74], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 247, 242] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 55 } },
    margin: { left: 14, right: 14 },
  })

  const fileName = `Jornada_${session.date ?? 'sin-fecha'}_${session.cuartel ?? 'cuartel'}.pdf`
  doc.save(fileName)
  return fileName
}

// ── Compartir vía Web Share API (menú nativo Android) ─────────────────────
export async function shareSession(session) {
  const row     = buildRow(session)
  const texto   = Object.entries(row).map(([k, v]) => `${k}: ${v}`).join('\n')
  const mensaje = `📋 *Reporte de Jornada WorkApp*\n\n${texto}`

  if (navigator.share) {
    await navigator.share({
      title: `Jornada ${session.date} — ${session.cuartel}`,
      text:  mensaje,
    })
  } else {
    // Fallback: copiar al portapapeles
    await navigator.clipboard.writeText(mensaje)
    return 'copied'
  }
}

// ── Copiar resumen en texto plano (para pegar en WhatsApp manualmente) ────
export async function copyToClipboard(session) {
  const row     = buildRow(session)
  const texto   = Object.entries(row).map(([k, v]) => `${k}: ${v}`).join('\n')
  const mensaje = `📋 Reporte de Jornada\n\n${texto}`
  await navigator.clipboard.writeText(mensaje)
}
