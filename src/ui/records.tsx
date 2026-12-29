// Small record-aware components shared across pages.
import type { Contact, EmailBlock, Experience } from '@/data/types'
import { useDB } from '@/data/db'
import { A, Avatar, Badge } from './kit'
import { fullName, fmtRange } from '@/lib/format'
import { workspace } from '@/services'

export function ContactLink({ id, sub, noAvatar }: { id?: string; sub?: React.ReactNode; noAvatar?: boolean }) {
  const c = useDB(d => d.contacts.find(x => x.id === id), [id])
  if (!c) return <span className="faint">Unknown contact</span>
  return <A to={`/community/${c.id}`} className="row" ><>{!noAvatar && <Avatar name={fullName(c)} />}<span style={{ minWidth: 0 }}><span className="strong ellipsis" style={{ display: 'block' }}>{fullName(c)}</span>{sub && <span className="xs faint ellipsis" style={{ display: 'block' }}>{sub}</span>}</span></></A>
}
export function ExperienceLink({ id }: { id?: string }) {
  const e = useDB(d => d.experiences.find(x => x.id === id), [id])
  if (!e) return <span className="faint">—</span>
  return <A to={`/experiences/${e.id}`} className="strong">{e.title}</A>
}
export const userNameOf = (id?: string) => id

/** Renders a branded email exactly as a recipient would see it, with placeholders resolved for the chosen contact. */
export function EmailPreview({ subject, preview, blocks, contact, experience, category, extra }: { subject: string; preview: string; blocks: EmailBlock[]; contact?: Contact; experience?: Experience; category: 'marketing' | 'transactional'; extra?: Record<string, string> }) {
  const p = (t: string) => workspace.personalise(t, contact, experience, extra)
  return <div className="print-sheet" style={{ border: '1px solid var(--line)', borderRadius: 10, overflow: 'hidden', background: '#F4EEE5', color: '#1A1714' }}>
    <div style={{ padding: '10px 14px', background: 'var(--surface)', color: 'var(--text)', borderBottom: '1px solid var(--line)', fontSize: 12.5 }}>
      <div className="row between"><span><span className="faint">From</span> Sahra &amp; Soul &lt;hello@demo.sahraandsoul.example&gt;</span><Badge tone={category === 'marketing' ? 'rust' : 'info'} plain>{category === 'marketing' ? 'Marketing' : 'Transactional'}</Badge></div>
      <div><span className="faint">To</span> {contact ? `${fullName(contact)} <${contact.email}>` : 'Recipient'}</div>
      <div className="strong mt4" style={{ fontSize: 14 }}>{p(subject)}</div>
      <div className="faint xs">{p(preview)}</div>
    </div>
    <div style={{ padding: '28px 22px', maxWidth: 560, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', fontFamily: 'var(--brand-font)', letterSpacing: '.22em', fontSize: 15, marginBottom: 6 }}>SAHRA &amp; SOUL</div>
      <div style={{ width: 60, height: 1, background: '#B8935F', margin: '0 auto 22px' }} />
      {blocks.map(b => {
        const t = p(b.content)
        switch (b.type) {
          case 'heading': return <h2 key={b.id} style={{ fontFamily: 'var(--brand-font)', fontWeight: 400, fontSize: 24, letterSpacing: '.02em', margin: '0 0 12px', color: '#1A1714' }}>{t}</h2>
          case 'text': return <p key={b.id} style={{ fontSize: 15, lineHeight: 1.65, margin: '0 0 14px', color: '#2B2620' }}>{t}</p>
          case 'details': return <div key={b.id} style={{ border: '1px solid #DCCFBC', borderRadius: 8, padding: '10px 14px', margin: '0 0 14px', fontSize: 14, background: '#FAF6EF' }}>{t}</div>
          case 'button': return <div key={b.id} style={{ margin: '6px 0 18px' }}><span style={{ display: 'inline-block', background: '#2A3320', color: '#F4EEE5', padding: '12px 22px', borderRadius: 999, fontSize: 13, letterSpacing: '.1em', textTransform: 'uppercase' }}>{t}</span><div className="xs" style={{ color: '#8A8070', marginTop: 6 }}>Links are inactive in the demonstration.</div></div>
          case 'quote': return <p key={b.id} style={{ fontFamily: 'var(--edit-font)', fontStyle: 'italic', fontSize: 20, textAlign: 'center', margin: '18px 0', color: '#4A1A0B' }}>{t}</p>
          case 'divider': return <hr key={b.id} style={{ borderColor: '#DCCFBC' }} />
          case 'image': return <div key={b.id} style={{ height: 140, borderRadius: 8, background: 'linear-gradient(160deg,#0E1013,#4A1A0B)', margin: '0 0 14px', display: 'grid', placeItems: 'center', color: '#EADFCF', fontSize: 12, letterSpacing: '.2em' }}>{t || 'IMAGE'}</div>
        }
      })}
      <div style={{ borderTop: '1px solid #DCCFBC', marginTop: 24, paddingTop: 14, fontSize: 11.5, color: '#8A8070', textAlign: 'center' }}>
        {category === 'marketing' ? <>You receive this because you joined the Sahra &amp; Soul member newsletter. <u>Unsubscribe</u> · <u>Update preferences</u></> : <>This message is about something you applied for, booked or bought.</>}
        <div className="mt4">Demonstration preview. Not sent.</div>
      </div>
    </div>
  </div>
}
export const expDates = (e?: Experience) => e ? fmtRange(e.startDate, e.endDate) : ''
