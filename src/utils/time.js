// Convierte segundos totales → { h, m, s }
export function toHMS(totalSeconds) {
  const s = Math.max(0, totalSeconds)
  return {
    h: Math.floor(s / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  }
}

// "07:23:45"
export function formatHMS(totalSeconds) {
  const { h, m, s } = toHMS(totalSeconds)
  return [h, m, s].map(n => String(n).padStart(2, '0')).join(':')
}

// "7h 23m" (para historial y reportes)
export function formatHM(totalSeconds) {
  const { h, m } = toHMS(totalSeconds)
  return `${h}h ${m}m`
}

// Porcentaje de progreso hacia las 8h (0–100)
export function progress8h(totalSeconds) {
  return Math.min(100, (totalSeconds / (8 * 3600)) * 100)
}

// Fecha legible: "Lun 29 May 2025"
export function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  if (isNaN(d)) {
    // Si ya viene como string local "29/5/2025"
    return dateStr
  }
  return d.toLocaleDateString('es-ES', { weekday:'short', day:'numeric', month:'short', year:'numeric' })
}

// "09:35 AM"
export function formatTime(ts) {
  if (!ts) return '--:--'
  return new Date(ts).toLocaleTimeString('es-ES', { hour:'2-digit', minute:'2-digit' })
}

// Hoy como "YYYY-MM-DD"
export function todayISO() {
  return new Date().toISOString().slice(0, 10)
}
