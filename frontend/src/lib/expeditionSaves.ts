interface SaveSlot {
  id: string
  label: string
  createdAt: number | null
}

interface SaveManifest {
  active: string
  slots: SaveSlot[]
}

type OpenResult = 'opening' | 'current' | 'missing' | 'unavailable'

const MANIFEST_KEY = 'retsu-save-index-v1'
const META_PREFIX = 'retsu-save-meta-v1/'
const TAB_SLOT_KEY = 'retsu-tab-save-v1'
const original: SaveSlot = { id: 'main', label: 'Primeira travessia', createdAt: null }

function storage(kind: 'localStorage' | 'sessionStorage') {
  try { return window[kind] } catch { return null }
}

function parse(raw: string | null): unknown {
  if (raw === null) return null
  try { return JSON.parse(raw) } catch { return null }
}

function object(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function readSlot(value: unknown): SaveSlot | null {
  const item = object(value)
  if (!item || typeof item.id !== 'string' || !/^run-[a-z0-9-]+$/.test(item.id)) return null
  if (typeof item.label !== 'string' || !item.label.trim()) return null
  if (typeof item.createdAt !== 'number' || !Number.isFinite(new Date(item.createdAt).getTime())) return null
  return { id: item.id, label: item.label.trim(), createdAt: item.createdAt }
}

function readManifest(saved: Storage | null): SaveManifest {
  const slots = new Map([[original.id, original]])
  if (!saved) return { active: original.id, slots: [...slots.values()] }
  let active: unknown
  try {
    const manifest = object(parse(saved.getItem(MANIFEST_KEY)))
    active = manifest?.active
    if (Array.isArray(manifest?.slots)) {
      for (const item of manifest.slots) {
        const slot = readSlot(item)
        if (slot) slots.set(slot.id, slot)
      }
    }
    // Books are additive, so even two tabs writing their indexes at the same
    // time cannot hide a newly created run.
    for (let i = 0; i < saved.length; i += 1) {
      const key = saved.key(i)
      if (!key?.startsWith(META_PREFIX)) continue
      const slot = readSlot(parse(saved.getItem(key)))
      if (slot && key === META_PREFIX + slot.id) slots.set(slot.id, slot)
    }
  } catch { /* Existing entries remain readable when possible. */ }

  return {
    active: typeof active === 'string' && slots.has(active) ? active : original.id,
    slots: [...slots.values()].sort((left, right) => (left.createdAt ?? 0) - (right.createdAt ?? 0)),
  }
}

function initialSlot() {
  const manifest = readManifest(storage('localStorage'))
  try {
    const session = storage('sessionStorage')
    const tabSlot = session?.getItem(TAB_SLOT_KEY)
    if (tabSlot && manifest.slots.some(({ id }) => id === tabSlot)) return tabSlot
    session?.setItem(TAB_SLOT_KEY, manifest.active)
  } catch { /* The local index is sufficient when session storage is unavailable. */ }
  return manifest.active
}

// Stores bind to this document's slot, even if another window changes the
// index. The implicit first run keeps the published keys for existing saves.
export const currentExpeditionSlot = initialSlot()

export function progressKey(base: string, slot = currentExpeditionSlot): string {
  return slot === original.id ? base : 'retsu-slot-v1/' + slot + '/' + base
}

export function listExpeditionSaves(): SaveSlot[] {
  return readManifest(storage('localStorage')).slots
}

function navigateToSave(saved: Storage, manifest: SaveManifest, id: string): OpenResult {
  try {
    saved.setItem(MANIFEST_KEY, JSON.stringify({ active: id, slots: manifest.slots }))
    const session = storage('sessionStorage')
    try { session?.setItem(TAB_SLOT_KEY, id) } catch { /* The active index is already saved. */ }
    const destination = new URL(import.meta.env.BASE_URL, document.baseURI)
    destination.hash = ''
    destination.search = ''
    window.location.assign(destination.href)
    return 'opening'
  } catch { return 'unavailable' }
}

export function openExpeditionSave(id: string): OpenResult {
  if (id === currentExpeditionSlot) return 'current'
  const saved = storage('localStorage')
  if (!saved) return 'unavailable'
  const manifest = readManifest(saved)
  return manifest.slots.some((slot) => slot.id === id) ? navigateToSave(saved, manifest, id) : 'missing'
}

export function createExpeditionSave(): OpenResult {
  const saved = storage('localStorage')
  if (!saved) return 'unavailable'
  const manifest = readManifest(saved)
  const createdAt = Date.now()
  const suffix = globalThis.crypto?.randomUUID?.() ?? createdAt.toString(36) + '-' + Math.random().toString(36).slice(2)
  const slot: SaveSlot = { id: 'run-' + suffix, label: 'Travessia ' + (manifest.slots.length + 1), createdAt }
  try {
    saved.setItem(META_PREFIX + slot.id, JSON.stringify(slot))
  } catch { return 'unavailable' }
  return navigateToSave(saved, readManifest(saved), slot.id)
}
