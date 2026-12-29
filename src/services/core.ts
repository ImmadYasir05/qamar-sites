// Cross-cutting services: identity, permissions, audit, activity, notifications and the domain event bus.
// In production every one of these checks runs on the server (see docs/SECURITY.md). Here they run in the
// browser so the demonstration behaves the same way, and the UI hides what a role cannot do.
import type { DB, Permission, Role, User, Ref, EntityType, AutomationEvent, DivisionId, Notification } from '@/data/types'
import { getDB, mutate } from '@/data/db'
import { uid } from '@/lib/ids'

export const SYSTEM_ID = 'system'

export function currentUser(d: DB = getDB()): User { return d.users.find(u => u.id === d.settings.currentUserId) ?? d.users[0] }
export function currentRole(d: DB = getDB()): Role {
  const id = d.settings.viewAsRoleId ?? currentUser(d).roleId
  return d.roles.find(r => r.id === id) ?? d.roles[0]
}
export function can(p: Permission, d: DB = getDB()) { return currentRole(d).permissions.includes(p) }
export class PermissionError extends Error { constructor(public permission: Permission) { super(`Your role can't do this (needs ${permission}).`) } }
export function require(p: Permission, d: DB = getDB()) { if (!can(p, d)) throw new PermissionError(p) }
export function userName(id?: string, d: DB = getDB()) { if (!id) return 'Unassigned'; if (id === SYSTEM_ID) return 'Sahra Command'; return d.users.find(u => u.id === id)?.name ?? 'Unknown' }

export function audit(d: DB, action: string, entity: Ref & { label: string }, detail = '') {
  d.audit.unshift({ id: uid('aud'), at: new Date().toISOString(), actorId: d.settings.currentUserId, action, entity, detail })
  if (d.audit.length > 800) d.audit.length = 800
}
export function activity(d: DB, p: { contactId?: string; division?: DivisionId; type: string; label: string; related?: Ref }) {
  d.activity.unshift({ id: uid('act'), at: new Date().toISOString(), actorId: d.settings.currentUserId, ...p })
  if (p.contactId) { const c = d.contacts.find(x => x.id === p.contactId); if (c) c.lastActivityAt = new Date().toISOString() }
}
export function notify(d: DB, n: Omit<Notification, 'id' | 'at' | 'read'>) {
  if (!d.settings.notificationPrefs[n.kind]) return
  d.notifications.unshift({ id: uid('ntf'), at: new Date().toISOString(), read: false, ...n })
}
export function trackRecent(type: EntityType, id: string, label: string, href: string) {
  mutate(d => {
    d.recent = [{ type, id, label, href, at: new Date().toISOString() }, ...d.recent.filter(r => !(r.type === type && r.id === id))].slice(0, 8)
  })
}

// ---- domain events → automation engine (registered by automations.ts to avoid an import cycle)
type Handler = (d: DB, event: AutomationEvent, subject: Ref | undefined, payload: Record<string, unknown>) => void
let handler: Handler | null = null
export function onDomainEvent(h: Handler) { handler = h }
export function emit(d: DB, event: AutomationEvent, subject?: Ref, payload: Record<string, unknown> = {}) { handler?.(d, event, subject, payload) }

// ---- notifications
export function markNotification(id: string, read = true) { mutate(d => { const n = d.notifications.find(x => x.id === id); if (n) n.read = read }) }
export function markAllRead() { mutate(d => d.notifications.forEach(n => n.read = true)) }
export function dismissNotification(id: string) { mutate(d => { const n = d.notifications.find(x => x.id === id); if (n) n.dismissed = true }) }

// ---- settings
export function setViewAs(roleId?: Role['id']) { mutate(d => { d.settings.viewAsRoleId = roleId; audit(d, 'settings.view-as', { type: 'user', id: d.settings.currentUserId, label: 'Role preview' }, roleId ? `Previewing as ${roleId}` : 'Back to own role') }) }
export function setTheme(theme: DB['settings']['theme']) { mutate(d => { d.settings.theme = theme }) }
export function toggleSidebar() { mutate(d => { d.settings.sidebarCollapsed = !d.settings.sidebarCollapsed }) }
