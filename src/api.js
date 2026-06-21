// ---------------------------------------------------------------------------
// Data layer. Two modes, chosen automatically by the VITE_API_URL env var.
//
//   LOCAL  mode (no VITE_API_URL): markers live in the browser's localStorage.
//          Per-device only, not shared between visitors. Good for trying it out.
//
//   SHARED mode (VITE_API_URL set): every call hits your Django REST API, so
//          all visitors read and write the same database. This is the "live,
//          anyone can edit" setup.
//
// The Django backend in /backend exposes exactly these endpoints:
//   GET    {API}/markers/         -> [marker, ...]
//   POST   {API}/markers/         -> created marker
//   PUT    {API}/markers/:id/     -> updated marker
//   DELETE {API}/markers/:id/     -> 204
// ---------------------------------------------------------------------------

import { SEED } from './data.js'

const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
export const usingApi = !!API
const LS_KEY = 'undercarriage.markers.v1'

let localId = 1
const nid = () => 'm' + (localId++) + '-' + Math.random().toString(36).slice(2, 7)

// ---- LOCAL helpers ----------------------------------------------------------
function readLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) return JSON.parse(raw)
  } catch (_) {}
  return null
}
function writeLocal(list) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(list)) } catch (_) {}
}

// ---- API helpers ------------------------------------------------------------
async function http(path, opts) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  })
  if (!res.ok) throw new Error('API ' + res.status + ' on ' + path)
  if (res.status === 204) return null
  return res.json()
}

// ---- Public API -------------------------------------------------------------
export async function loadMarkers() {
  if (usingApi) {
    const list = await http('/markers/', { method: 'GET' })
    // If the live DB is empty, seed it once so first-run isn't blank.
    if (Array.isArray(list) && list.length === 0) {
      const created = []
      for (const m of SEED) created.push(await http('/markers/', { method: 'POST', body: JSON.stringify(m) }))
      return created
    }
    return list
  }
  // local
  let list = readLocal()
  if (!list) {
    list = SEED.map((m) => ({ ...m, id: nid() }))
    writeLocal(list)
  }
  return list
}

export async function createMarker(marker) {
  if (usingApi) return http('/markers/', { method: 'POST', body: JSON.stringify(marker) })
  const created = { ...marker, id: nid() }
  return created // caller updates state; persistLocal() saves
}

export async function updateMarker(id, marker) {
  if (usingApi) return http('/markers/' + id + '/', { method: 'PUT', body: JSON.stringify(marker) })
  return { ...marker, id }
}

export async function deleteMarker(id) {
  if (usingApi) return http('/markers/' + id + '/', { method: 'DELETE' })
  return null
}

// Called by the app after any local-mode mutation to persist the whole list.
export function persistLocal(list) {
  if (!usingApi) writeLocal(list)
}
