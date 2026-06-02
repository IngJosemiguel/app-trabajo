import { useState, useEffect, useRef, useCallback } from 'react'
import { getActiveSession, saveSession, updateSession } from '../db/index'

const LS_KEY    = 'jornada_active'
const WARN_SECS = 7.5 * 3600
const MAX_SECS  = 8   * 3600

function notify(title, body) {
  if (typeof Notification === 'undefined') return
  if (Notification.permission !== 'granted') return
  new Notification(title, { body, icon: '/vite.svg', silent: false })
}

async function requestNotifPermission() {
  if (typeof Notification === 'undefined') return
  if (Notification.permission === 'default') {
    await Notification.requestPermission()
  }
}

function readLocal() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) } catch { return null }
}
function writeLocal(data) {
  if (data) localStorage.setItem(LS_KEY, JSON.stringify(data))
  else localStorage.removeItem(LS_KEY)
}

export function useTimer(onAutoStop) {
  const [session, setSession] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const [paused,  setPaused]  = useState(false)
  const intervalRef     = useRef(null)
  const dbIdRef         = useRef(null)
  const notifiedWarnRef = useRef(false)

  const calcElapsed = useCallback((s) => {
    if (!s) return 0
    const pausedMs = (s.pauses || []).reduce((acc, p) => {
      const end = p.end ?? Date.now()
      return acc + (end - p.start)
    }, 0)
    return Math.floor((Date.now() - s.startTime - pausedMs) / 1000)
  }, [])

  const startTicker = useCallback((s) => {
    clearInterval(intervalRef.current)
    intervalRef.current = setInterval(() => {
      const secs = calcElapsed(s)
      setElapsed(secs)

      // Aviso a las 7h30m — solo una vez por jornada
      if (secs >= WARN_SECS && !notifiedWarnRef.current) {
        notifiedWarnRef.current = true
        notify('WorkApp — Quedan 30 minutos', 'Tu jornada se cerrará automáticamente en 30 minutos.')
      }

      // Auto-stop a las 8 horas
      if (secs >= MAX_SECS) {
        clearInterval(intervalRef.current)
        notify('WorkApp — Jornada completada', 'Se completaron las 8 horas. Registra tus metros.')
        onAutoStop?.()
      }
    }, 1000)
  }, [calcElapsed, onAutoStop])

  // Solo al montar: recuperar sesión activa (de localStorage o IndexedDB)
  useEffect(() => {
    async function recover() {
      const local = readLocal()
      if (local) {
        setSession(local)
        dbIdRef.current = local.dbId
        if (local.currentPause) {
          setPaused(true)
          setElapsed(calcElapsed(local))
        } else {
          setPaused(false)
          startTicker(local)
        }
        return
      }
      const active = await getActiveSession()
      if (active) {
        const s = { ...active, dbId: active.id }
        setSession(s)
        writeLocal(s)
        dbIdRef.current = active.id
        startTicker(s)
      }
    }
    recover()
    return () => clearInterval(intervalRef.current)
  // calcElapsed y startTicker son estables (useCallback sin deps cambiantes).
  // El efecto es intencionalmente de solo-montaje para no re-ejecutar la
  // recuperación cada vez que cambia la sesión.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const start = useCallback(async (cuartel, campo, jiron) => {
    await requestNotifPermission()
    notifiedWarnRef.current = false

    const now = Date.now()
    let gps = null
    try {
      const pos = await new Promise((res, rej) =>
        navigator.geolocation.getCurrentPosition(res, rej, { timeout: 6000, enableHighAccuracy: true })
      )
      gps = {
        lat: +pos.coords.latitude.toFixed(6),
        lon: +pos.coords.longitude.toFixed(6),
        acc: Math.round(pos.coords.accuracy),
      }
    } catch { /* permiso denegado o sin GPS — continúa sin él */ }

    const s = {
      date:         new Date().toLocaleDateString('es-ES'),
      cuartel:      cuartel || 'Sin cuartel',
      campo:        campo   || '',
      jiron:        jiron   || '',
      startTime:    now,
      endTime:      null,
      pauses:       [],
      currentPause: null,
      meters:       null,
      gps,
      status:       'active',
    }
    const id   = await saveSession(s)
    const full = { ...s, dbId: id }
    setSession(full)
    writeLocal(full)
    dbIdRef.current = id
    setElapsed(0)
    setPaused(false)
    startTicker(full)
  }, [startTicker])

  const togglePause = useCallback(() => {
    if (!session) return

    if (paused) {
      const now    = Date.now()
      const pauses = session.pauses.map((p, i) =>
        i === session.pauses.length - 1 ? { ...p, end: now } : p
      )
      const updated = { ...session, currentPause: null, pauses }
      setSession(updated)
      writeLocal(updated)
      dbIdRef.current && updateSession(dbIdRef.current, { pauses })
      setPaused(false)
      startTicker(updated)
    } else {
      const now     = Date.now()
      const updated = {
        ...session,
        currentPause: now,
        pauses: [...(session.pauses || []), { start: now, end: null }],
      }
      setSession(updated)
      writeLocal(updated)
      clearInterval(intervalRef.current)
      setPaused(true)
    }
  }, [session, paused, startTicker])

  const stop = useCallback(async (totalMeters, mapGps, comentario) => {
    if (!session) return null
    clearInterval(intervalRef.current)

    const secs   = calcElapsed(session)
    const hours  = secs / 3600
    const totalM = totalMeters ? Math.round(Number(totalMeters)) : null
    const mPerH  = totalM && hours > 0 ? +(totalM / hours).toFixed(2) : null
    // Si el usuario midió en el mapa, esas coordenadas son más precisas (estaba en el campo)
    const finalGps = mapGps ?? session.gps ?? null

    const completed = {
      ...session,
      endTime:       Date.now(),
      meters:        totalM,
      metersPerHour: mPerH,
      totalSeconds:  secs,
      status:        'completed',
      gps:           finalGps,
      comentario:    comentario ?? null,
    }

    if (dbIdRef.current) {
      await updateSession(dbIdRef.current, {
        endTime:       completed.endTime,
        meters:        completed.meters,
        metersPerHour: completed.metersPerHour,
        totalSeconds:  completed.totalSeconds,
        status:        completed.status,
        pauses:        completed.pauses,
        gps:           finalGps,
        comentario:    comentario ?? null,
      })
    }

    writeLocal(null)
    setSession(null)
    setElapsed(0)
    setPaused(false)
    return { ...completed, id: dbIdRef.current }
  }, [session, calcElapsed])

  const forceElapsed = useCallback((targetSecs) => {
    if (!session) return
    const fakeStart = Date.now() - targetSecs * 1000
    const updated   = { ...session, startTime: fakeStart, pauses: [] }
    setSession(updated)
    writeLocal(updated)
    setElapsed(targetSecs)
    startTicker(updated)
  }, [session, startTicker])

  return { session, elapsed, paused, start, stop, togglePause, forceElapsed }
}
