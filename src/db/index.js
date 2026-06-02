import Dexie from 'dexie'

// Base de datos local — funciona 100% sin internet
export const db = new Dexie('JornadaDB')

db.version(1).stores({
  // id: auto, date: fecha YYYY-MM-DD, cuartel: nombre del cuartel
  // startTime/endTime: timestamps en ms (Date.now())
  // meters: metros trabajados (ingresados por el usuario)
  // status: 'active' | 'completed' | 'auto-stopped'
  sessions: '++id, date, status, cuartel',
})

// ── Helpers ──────────────────────────────────────────────────────────────────

export async function saveSession(session) {
  return db.sessions.add(session)
}

export async function updateSession(id, changes) {
  return db.sessions.update(id, changes)
}

export async function getSession(id) {
  return db.sessions.get(id)
}

export async function getAllSessions() {
  return db.sessions.orderBy('id').reverse().toArray()
}

export async function getActiveSession() {
  return db.sessions.where('status').equals('active').first()
}

export async function deleteSession(id) {
  return db.sessions.delete(id)
}

// ── Papelera (soft-delete) ────────────────────────────────────────────────────

export async function moveToTrash(id) {
  return db.sessions.update(id, { status: 'trash', deletedAt: Date.now() })
}

export async function getTrashSessions() {
  const items = await db.sessions.where('status').equals('trash').toArray()
  return items.sort((a, b) => b.deletedAt - a.deletedAt)
}

export async function restoreSession(id) {
  return db.sessions.update(id, { status: 'completed', deletedAt: undefined })
}

export async function permanentDelete(id) {
  return db.sessions.delete(id)
}

// Borra definitivamente los registros de papelera con más de 15 días
export async function purgeOldTrash() {
  const cutoff = Date.now() - 15 * 24 * 60 * 60 * 1000
  const old = await db.sessions
    .where('status').equals('trash')
    .filter(s => (s.deletedAt ?? 0) < cutoff)
    .toArray()
  await Promise.all(old.map(s => db.sessions.delete(s.id)))
}
