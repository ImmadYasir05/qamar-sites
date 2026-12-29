// The one local writer allowed in Settings. It only touches d.settings fields and always records an audit entry.
// In production this is a server endpoint that checks settings.manage before saving.
import type { Settings } from '@/data/types'
import { mutate, getDB } from '@/data/db'
import { core } from '@/services'

/** Applies a change to organisation settings after checking permission, then writes an audit entry. */
export function writeSettings(label: string, detail: string, recipe: (s: Settings) => void) {
  core.require('settings.manage')
  mutate(d => {
    recipe(d.settings)
    core.audit(d, 'settings.update', { type: 'user', id: d.settings.currentUserId, label }, detail)
  })
}

/** Shallow diff for audit details, e.g. "Legal name, Time zone". */
export function changedKeys<T extends object>(before: T, after: T, labels: Partial<Record<keyof T, string>>) {
  return (Object.keys(after) as (keyof T)[]).filter(k => JSON.stringify(before[k]) !== JSON.stringify(after[k])).map(k => labels[k] ?? String(k))
}

export const settingsSnapshot = () => structuredClone(getDB().settings)

/** Records an audit entry without changing settings (for example a full data export). */
export function recordAudit(action: string, label: string, detail: string) {
  mutate(d => { core.audit(d, action, { type: 'user', id: d.settings.currentUserId, label }, detail) })
}
