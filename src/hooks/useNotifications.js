import { useCallback } from 'react'

// Solicita permiso de notificaciones (llamar al primer tap del usuario)
export async function requestPermission() {
  if (!('Notification' in window)) return false
  if (Notification.permission === 'granted') return true
  const result = await Notification.requestPermission()
  return result === 'granted'
}

// Muestra notificación nativa en Android
function notify(title, body, tag = 'jornada') {
  if (Notification.permission !== 'granted') return
  new Notification(title, {
    body,
    tag,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [200, 100, 200],
    requireInteraction: true,   // no se cierra sola en Android
  })
  // Vibración adicional vía navigator si está disponible
  if ('vibrate' in navigator) navigator.vibrate([300, 100, 300, 100, 300])
}

// Programa las alertas de 7h30m y auto-stop a 8h
// Devuelve una función para cancelarlas si el usuario para antes
export function useNotifications() {
  const schedule = useCallback((startTime, onAutoStop) => {
    const now       = Date.now()
    const elapsed   = now - startTime
    const ms730     = 7.5 * 3600 * 1000 - elapsed   // tiempo restante hasta 7h30m
    const ms800     = 8.0 * 3600 * 1000 - elapsed   // tiempo restante hasta 8h

    const ids = []

    if (ms730 > 0) {
      ids.push(setTimeout(() => {
        notify(
          '⏰ 7 horas y 30 minutos',
          'Llevas 7h 30m trabajando. Prepárate para terminar en 30 minutos.',
          'warn-730'
        )
      }, ms730))
    }

    if (ms800 > 0) {
      ids.push(setTimeout(() => {
        notify(
          '🛑 8 Horas completadas — PARAR',
          'La jornada ha llegado a su límite de 8 horas. Termina ahora.',
          'auto-stop'
        )
        onAutoStop?.()
      }, ms800))
    }

    // Devuelve función para limpiar los timeouts si el usuario para antes
    return () => ids.forEach(clearTimeout)
  }, [])

  return { schedule, requestPermission }
}
