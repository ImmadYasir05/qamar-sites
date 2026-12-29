// One inbox conversation: messages, internal notes, contact linking, triage controls and a draft composer.
import { useState } from 'react'
import type { DivisionId, InboxThread } from '@/data/types'
import { useDB, getDB } from '@/data/db'
import { workspace, core } from '@/services'
import { navigate, setQuery } from '@/lib/router'
import { fmtDateTime, fullName, plural, relDay } from '@/lib/format'
import { Btn, Badge, Status, DivTag, Avatar, UserAvatar, UserSelect, When, MoreMenu, Menu, Seg, Modal, SearchInput, Empty, A, attempt, toast, confirm } from '@/ui/kit'
import { ContactLink } from '@/ui/records'
import { Icon } from '@/ui/icons'
import { NewContact } from '@/shell/QuickCreate'
import { CATEGORIES, CHANNELS, msgTime } from './inboxShared'

const ok = (fn: () => void) => attempt(() => { fn(); return true }) === true
const DIVS: { id: DivisionId; name: string }[] = [{ id: 'soul', name: 'Sahra & Soul' }, { id: 'strength', name: 'Sahra & Strength' }, { id: 'strikers', name: 'Soul Strikers FC' }, { id: 'academy', name: 'Sahra Academy' }]

export function ThreadView({ id }: { id: string }) {
  const t = useDB(d => d.threads.find(x => x.id === id), [id])!
  const contact = useDB(d => (t.contactId ? d.contacts.find(c => c.id === t.contactId) : undefined), [t.contactId])
  const contactInfo = useDB(d => contact ? { apps: d.applications.filter(a => a.contactId === contact.id && ['new', 'under-review', 'info-requested', 'waitlisted'].includes(a.status)).length, other: d.threads.filter(x => x.contactId === contact.id && x.id !== id).length } : null, [contact?.id, id])
  const emailMatch = useDB(d => t.contactId ? undefined : d.contacts.find(c => c.status === 'active' && c.email.toLowerCase() === t.email.toLowerCase()), [t.contactId, t.email])
  const tasks = useDB(d => d.tasks.filter(x => t.taskIds.includes(x.id)), [id, t.taskIds.length])
  const users = useDB(d => d.users)
  const draft = t.messages.find(m => m.draft)
  const [mode, setMode] = useState<'reply' | 'note'>('reply')
  const [reply, setReply] = useState(draft?.body ?? '')
  const [note, setNote] = useState('')
  const [picker, setPicker] = useState(false)
  const [creating, setCreating] = useState(false)
  const ch = CHANNELS[t.channel]
  const first = (contact?.firstName ?? t.name.split(' ')[0]) || 'there'
  const me = core.currentUser().name.split(' ')[0]

  const stream = [
    ...t.messages.map(m => ({ kind: 'msg' as const, at: m.at, m })),
    ...t.notes.map(n => ({ kind: 'note' as const, at: n.at, n })),
  ].sort((a, b) => a.at.localeCompare(b.at))

  const save = (patch: Partial<InboxThread>, msg: string) => { if (ok(() => workspace.saveThread(id, patch))) toast(msg) }
  const setStatus = (s: InboxThread['status']) => { const prev = t.status; if (s === prev) return; if (ok(() => workspace.saveThread(id, { status: s }))) toast(s === 'resolved' ? 'Conversation resolved' : `Marked as ${s}`, { action: { label: 'Undo', onClick: () => workspace.saveThread(id, { status: prev }) } }) }
  const link = (cid: string) => { if (ok(() => workspace.linkThreadContact(id, cid))) { const c = getDB().contacts.find(x => x.id === cid); toast(`Linked to ${fullName(c)}. Added to their journey.`) } }
  const unlink = async () => { if (await confirm({ title: 'Unlink this contact?', body: 'The conversation stays in the inbox. The journey entry already recorded on the contact is kept.', confirmLabel: 'Unlink' })) save({ contactId: undefined }, 'Contact unlinked') }
  const followUp = () => { if (!ok(() => workspace.threadTask(id))) return; const tid = getDB().threads.find(x => x.id === id)?.taskIds.at(-1); toast('Follow-up task created, due in two days', tid ? { action: { label: 'Open', onClick: () => navigate(`/operations?task=${tid}`) } } : {}) }
  const saveDraft = () => { const b = reply.trim(); if (!b) return; if (ok(() => workspace.saveDraftReply(id, b))) toast('Draft saved · not sent') }
  const discard = async () => {
    if (!draft) { setReply(''); return }
    if (!(await confirm({ title: 'Discard this draft?', danger: true, confirmLabel: 'Discard', body: 'The saved reply draft is removed from the conversation.' }))) return
    const body = draft.body
    if (ok(() => workspace.saveThread(id, { messages: t.messages.filter(m => !m.draft) }))) { setReply(''); toast('Draft discarded', { action: { label: 'Undo', onClick: () => { workspace.saveDraftReply(id, body); setReply(body) } } }) }
  }
  const addNote = () => { const b = note.trim(); if (!b) return; if (ok(() => workspace.addThreadNote(id, b))) { setNote(''); toast('Internal note added') } }
  const snippets = [
    { label: 'Thank you, following up', text: `Salaam ${first},\n\nThank you for reaching out. I'm checking the details with the team and will come back to you within two days.\n\nWarmly,\n${me}` },
    { label: 'Point to the application', text: `Salaam ${first},\n\nThank you for your interest. The best next step is the application form on our website. Every application is read by a person on the team, and we'll be in touch either way.\n\nWarmly,\n${me}` },
    { label: 'Ask a follow-up question', text: `Salaam ${first},\n\nThank you for your message. So I can help properly, could you tell me a little more about what you're looking for?\n\nWarmly,\n${me}` },
  ]

  return <>
    <div className="ibx-th">
      <div className="row gap8" style={{ alignItems: 'flex-start' }}>
        <Btn size="sm" variant="ghost" icon="chevronLeft" className="ibx-back" onClick={() => setQuery({ thread: undefined })}>Back</Btn>
        <div className="grow" style={{ minWidth: 0 }}>
          <h2>{t.subject}</h2>
          <div className="row wrap gap8 xs muted mt4">
            <span>{t.name} &lt;{t.email}&gt;</span>
            <span className="row gap4"><Icon name={ch.icon} size={12} />{ch.label}</span>
            <span className="chip">{CATEGORIES.find(c => c.id === t.category)?.label}</span>
          </div>
        </div>
        <MoreMenu items={[
          { label: 'Create follow-up task', icon: 'checks', perm: 'tasks.write', onClick: followUp },
          { label: 'Mark as unread', icon: 'dot', onClick: () => { workspace.saveThread(id, { unread: true }); setQuery({ thread: undefined }); toast('Marked as unread') } },
          ...(contact ? [{ label: `Open ${contact.firstName}'s profile`, icon: 'user', to: `/community/${contact.id}` }] : []),
        ]} />
      </div>
      <div className="ibx-ctrl">
        <Seg label="Status" value={t.status} onChange={setStatus} options={[{ id: 'open', label: 'Open' }, { id: 'waiting', label: 'Waiting' }, { id: 'resolved', label: 'Resolved' }]} />
        <select className="select sm" aria-label="Priority" value={t.priority} onChange={e => save({ priority: e.target.value as InboxThread['priority'] }, 'Priority updated')}><option value="high">High priority</option><option value="normal">Normal priority</option><option value="low">Low priority</option></select>
        <UserSelect value={t.assigneeId} onChange={v => save({ assigneeId: v }, v ? `Assigned to ${users.find(u => u.id === v)?.name}` : 'Unassigned')} />
        <select className="select sm" aria-label="Division" value={t.division ?? ''} onChange={e => save({ division: (e.target.value || undefined) as DivisionId | undefined }, 'Division updated')}><option value="">No division</option>{DIVS.map(dv => <option key={dv.id} value={dv.id}>{dv.name}</option>)}</select>
      </div>
    </div>

    <div className="ibx-body">
      {ch.logged && <div className="callout info"><Icon name="info" /><div className="grow"><strong>Logged manually.</strong> This conversation happened in {t.channel === 'instagram-logged' ? 'Instagram' : 'WhatsApp'} and a team member recorded it here. Command doesn't read Instagram DMs or WhatsApp messages without an authorised API connection, so replies go out from the app itself.</div></div>}

      {/* Linked contact */}
      <div className="ibx-card">
        {contact ? <div className="row wrap gap12">
          <div className="grow" style={{ minWidth: 180 }}><ContactLink id={contact.id} sub={`${contact.email} · ${contact.city}${contact.region ? `, ${contact.region}` : ''}`} /></div>
          <div className="row wrap gap8 xs muted">
            {contact.divisions.map(dv => <DivTag key={dv} id={dv} short />)}
            {contactInfo && contactInfo.apps > 0 && <A to={`/community/${contact.id}`}><Badge tone="info" plain>{plural(contactInfo.apps, 'open application')}</Badge></A>}
            {contactInfo && contactInfo.other > 0 && <span>{plural(contactInfo.other, 'other conversation')}</span>}
          </div>
          <span className="row gap4"><Btn size="xs" variant="ghost" perm="contacts.write" onClick={() => setPicker(true)}>Change</Btn><Btn size="xs" variant="ghost" perm="contacts.write" onClick={unlink}>Unlink</Btn></span>
        </div> : <div className="row wrap gap8">
          <Avatar name={t.name} />
          <div className="grow" style={{ minWidth: 180 }}><div className="small strong">Not linked to a contact</div><div className="xs faint">Link {t.name} to their record so this enquiry joins their journey.</div></div>
          {emailMatch && <Btn size="sm" variant="primary" icon="link" perm="contacts.write" onClick={() => link(emailMatch.id)}>Link to {fullName(emailMatch)}</Btn>}
          <Btn size="sm" icon="search" perm="contacts.write" onClick={() => setPicker(true)}>Link to contact</Btn>
          <Btn size="sm" icon="plus" perm="contacts.write" onClick={() => setCreating(true)}>New contact</Btn>
        </div>}
        {emailMatch && !contact && <div className="xs faint mt8">{fullName(emailMatch)} already uses {t.email}.</div>}
      </div>

      {/* Messages and notes */}
      <div className="ibx-stream">
        {stream.map(it => it.kind === 'msg'
          ? <div key={it.m.id} className={`ibx-msg-w ${it.m.draft ? 'draft' : it.m.from}`}>
              <div className={`ibx-msg ${it.m.draft ? 'draft' : it.m.from}`}>{it.m.body}</div>
              <div className="ibx-meta">
                {it.m.draft ? <><Badge tone="gold" plain>Draft · not sent</Badge><span>{core.userName(it.m.by)}</span></> : it.m.from === 'contact' ? <span>{t.name}</span> : <span className="row gap4"><UserAvatar id={it.m.by} />{core.userName(it.m.by)}</span>}
                <span title={fmtDateTime(it.m.at)}>{msgTime(it.m.at)}</span>
              </div>
            </div>
          : <div key={it.n.id}>
              <div className="ibx-note"><div className="row gap8 xs" style={{ marginBottom: 3, color: 'var(--text-2)' }}><Icon name="lock" size={12} /><span className="strong">Internal note</span><span>· {core.userName(it.n.by)}</span><span className="end faint" title={fmtDateTime(it.n.at)}>{msgTime(it.n.at)}</span></div>{it.n.body}</div>
            </div>)}
      </div>

      {/* Follow-up tasks */}
      <div className="row wrap gap8">
        <span className="xs faint">{tasks.length ? 'Follow-up tasks' : 'No follow-up tasks yet'}</span>
        {tasks.map(tk => <A key={tk.id} to={`/operations?task=${tk.id}`} className="chip"><Icon name="checks" size={12} />{tk.title.replace(/^Follow up: /, '')}<span className="faint">{tk.dueDate ? `· ${relDay(tk.dueDate)}` : ''}</span><Status value={tk.status} /></A>)}
        <Btn size="xs" variant="ghost" icon="plus" perm="tasks.write" onClick={followUp}>Follow-up task</Btn>
      </div>
    </div>

    {/* Composer */}
    <div className={`ibx-comp ${mode === 'note' ? 'note' : ''}`}>
      <div className="row gap8 mb8">
        <Seg label="Composer" value={mode} onChange={setMode} options={[{ id: 'reply', label: 'Reply draft' }, { id: 'note', label: 'Internal note' }]} />
        {mode === 'reply' && <Menu align="end" items={[{ header: 'Insert a starting point' }, ...snippets.map(s => ({ label: s.label, onClick: () => setReply(reply.trim() ? `${reply.trim()}\n\n${s.text}` : s.text) }))]} trigger={p => <Btn size="xs" variant="ghost" icon="sparkle" className="end" {...p}>Snippets</Btn>} />}
      </div>
      {mode === 'reply' ? <>
        <textarea className="textarea" style={{ minHeight: 84 }} value={reply} onChange={e => setReply(e.target.value)} placeholder={`Write a reply to ${first}`} aria-label="Reply draft" onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) saveDraft() }} />
        <div className="row wrap gap8 mt8">
          <span className="xs faint grow" style={{ minWidth: 200 }}>{ch.logged ? `Draft · not sent. Copy it into ${t.channel === 'instagram-logged' ? 'Instagram' : 'WhatsApp'} yourself; Command can't send there.` : 'Draft · not sent. Sending needs an approved email integration.'}</span>
          {(reply || draft) && <Btn size="sm" variant="ghost" onClick={discard}>{draft ? 'Discard draft' : 'Clear'}</Btn>}
          <Btn size="sm" icon="copy" disabled={!reply.trim()} onClick={() => navigator.clipboard?.writeText(reply).then(() => toast('Draft copied'), () => toast('Copying is not available in this browser', { tone: 'bad' }))}>Copy</Btn>
          <Btn size="sm" variant="primary" icon="edit" disabled={!reply.trim() || reply.trim() === draft?.body} onClick={saveDraft}>{draft ? 'Update draft' : 'Save draft'}</Btn>
        </div>
      </> : <>
        <textarea className="textarea" style={{ minHeight: 84 }} value={note} onChange={e => setNote(e.target.value)} placeholder="Add context for the team" aria-label="Internal note" onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) addNote() }} />
        <div className="row wrap gap8 mt8">
          <span className="xs faint grow"><Icon name="lock" size={11} /> Internal. Only the team sees notes; they are never sent to {first}.</span>
          <Btn size="sm" variant="primary" disabled={!note.trim()} onClick={addNote}>Add note</Btn>
        </div>
      </>}
    </div>

    {picker && <LinkContactModal thread={t} onClose={() => setPicker(false)} onPick={cid => { link(cid); setPicker(false) }} onCreate={() => { setPicker(false); setCreating(true) }} />}
    {creating && <NewContact onClose={() => setCreating(false)} onCreated={cid => { setCreating(false); link(cid) }} />}
  </>
}

function LinkContactModal({ thread, onClose, onPick, onCreate }: { thread: InboxThread; onClose: () => void; onPick: (id: string) => void; onCreate: () => void }) {
  const [q, setQ] = useState(thread.name.includes(' ') && !/enquiry|member|school/i.test(thread.name) ? thread.name : '')
  const results = useDB(d => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const em = thread.email.toLowerCase()
    return d.contacts.filter(c => c.status === 'active')
      .map(c => {
        const hay = `${c.firstName} ${c.lastName} ${c.email} ${c.city}`.toLowerCase()
        const score = c.email.toLowerCase() === em ? 0 : words.length && words.every(w => hay.includes(w)) ? (`${c.firstName} ${c.lastName}`.toLowerCase() === q.trim().toLowerCase() ? 1 : 2) : 9
        return { c, score }
      })
      .filter(x => x.score < 9)
      .sort((a, b) => a.score - b.score || a.c.lastName.localeCompare(b.c.lastName))
      .slice(0, 12)
  }, [q, thread.email])
  return <Modal open onClose={onClose} title="Link to a contact" sub={<>From the enquiry: {thread.name} &lt;{thread.email}&gt;</>}
    footer={<><span className="xs faint grow">Linking adds this enquiry to the person's journey.</span><Btn icon="plus" perm="contacts.write" onClick={onCreate}>Create new contact</Btn><Btn onClick={onClose}>Cancel</Btn></>}>
    <SearchInput value={q} onChange={setQ} placeholder="Search by name, email or city" autoFocus />
    <div className="mt12 divide" style={{ border: '1px solid var(--line)', borderRadius: 8, overflow: 'hidden' }}>
      {results.length ? results.map(({ c, score }) => <button key={c.id} className="list-row" onClick={() => onPick(c.id)}>
        <Avatar name={fullName(c)} />
        <div className="grow" style={{ minWidth: 0 }}><div className="small strong">{fullName(c)}</div><div className="xs faint ellipsis">{c.email} · {c.city}{c.region ? `, ${c.region}` : ''}</div></div>
        {score === 0 && <Badge tone="ok" plain>Same email</Badge>}
        {c.duplicateOf && <Badge tone="gold" plain>Possible duplicate</Badge>}
        <span className="btn sm">Link</span>
      </button>) : <Empty icon="search" title={q ? 'No matching contacts' : 'Search for a person'} body={q ? 'Create a new contact if this is someone new.' : 'Type a name, email or city.'} />}
    </div>
  </Modal>
}
