// Guided client demonstration: eight scenes that tell one connected story.
import { useEffect, useState } from 'react'
import { Btn } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { navigate, useRoute } from '@/lib/router'
import { useDB } from '@/data/db'
import type { DB } from '@/data/types'
import { cx } from '@/lib/format'

interface Scene { title: string; story: string; to: string; steps: { text: string; done?: (d: DB, t0: string) => boolean }[]; target?: string }
export const SCENES: Scene[] = [
  { title: 'Executive overview', to: '/overview', target: 'division-switcher', story: 'Four divisions, one organisation, one morning view.', steps: [
    { text: 'Read the decision queue first: what needs Ameena today.' },
    { text: 'Compare revenue by division and the application pipeline.' },
    { text: 'Use the division switcher (top left) to focus on Sahra & Strength, then back to All.' },
  ] },
  { title: 'A retreat application', to: '/applications/app_amira', target: 'accept', story: 'Amira applied for Bangladesh from the website three days ago.', steps: [
    { text: 'Read her answers, the reviewer’s note and the linked contact.' },
    { text: 'Press Accept. Only an authorised person can decide; nothing accepts itself.', done: d => d.applications.find(a => a.id === 'app_amira')?.status === 'accepted' },
    { text: 'See capacity move, the participant record appear and the welcome task created.', done: d => d.participants.some(p => p.applicationId === 'app_amira') },
  ] },
  { title: 'Retreat operations', to: '/experiences/exp_bangladesh', story: 'Everything about Uplift Our Ummah in one command centre.', steps: [
    { text: 'Participants: Amira is now on the list with her preparation checklist.' },
    { text: 'Itinerary: drag an activity, then preview the participant-facing version.' },
    { text: 'Payments and Budget: deposits received, forecast costs in BDT and USD kept separate.' },
    { text: 'Tasks: what is still outstanding before March.' },
  ] },
  { title: 'Fajr Move Club check-in', to: '/strength/checkin', target: 'checkin-search', story: 'After Fajr, on a phone, at the masjid door.', steps: [
    { text: 'Search “Sara” and open Sara Yusuf.' },
    { text: 'Her weekly pass shows how many classes are left. Check her in.', done: (d, t0) => d.attendance.some(a => a.contactId === 'con_sara' && a.at > t0) },
    { text: 'Try to check her in again: it is refused, so no second credit is used.' },
  ] },
  { title: 'One person, four divisions', to: '/community/con_layla', story: 'Layla joined the newsletter, came to a farm day, went on a retreat, trains with Ameena and now asks about the Academy.', steps: [
    { text: 'Scroll her journey: every division on one timeline.' },
    { text: 'Notice consent and communication preferences sit with the person.' },
    { text: 'Her Academy application links straight back to the pipeline.' },
  ] },
  { title: 'Marketing a retreat', to: '/marketing?tab=campaigns&new=1', story: 'A last-call campaign for the Bangladesh retreat.', steps: [
    { text: 'Create a campaign linked to the Bangladesh retreat.', done: d => d.campaigns.length > 4 },
    { text: 'Pick the “Retreat alumnae” segment: only consented contacts count.' },
    { text: 'Open the email and preview it personalised for one person. Nothing is sent.' },
  ] },
  { title: 'Website management', to: '/website?entry=cnt_exp_shenandoah', story: 'The Shenandoah weekend is still a draft.', steps: [
    { text: 'Edit the description, then publish it.', done: d => d.content.find(c => c.id === 'cnt_exp_shenandoah')?.status === 'published' },
    { text: 'Open the public preview: the listing, detail page and calendar all update from one record.' },
    { text: 'Revision history keeps every version, so changes can be undone.' },
  ] },
  { title: 'Business reporting', to: '/analytics', story: 'How is the organisation doing, and where?', steps: [
    { text: 'Change the period and compare with the previous one.' },
    { text: 'Switch the division filter to see each business on its own.' },
    { text: 'Drill into a number to see the records behind it. Every figure here is simulated.' },
  ] },
]
export interface GuideState { isOpen: boolean; scene: number; setScene: (n: number) => void; t0: string; toggle: () => void; close: () => void; open: () => void }
export function useGuide(): GuideState {
  const [isOpen, setOpen] = useState(() => sessionStorage.getItem('sc:guide') === '1')
  const [scene, setScene] = useState(() => Number(sessionStorage.getItem('sc:guide-scene') ?? 0))
  const [t0] = useState(() => { const ex = sessionStorage.getItem('sc:guide-t0'); if (ex) return ex; const t = new Date().toISOString(); sessionStorage.setItem('sc:guide-t0', t); return t })
  useEffect(() => { sessionStorage.setItem('sc:guide', isOpen ? '1' : '0') }, [isOpen])
  useEffect(() => { sessionStorage.setItem('sc:guide-scene', String(scene)) }, [scene])
  return { isOpen, scene, setScene, t0, toggle: () => setOpen(o => !o), close: () => setOpen(false), open: () => setOpen(true) }
}
export function DemoGuide({ state }: { state: GuideState }) {
  const route = useRoute()
  const s = SCENES[state.scene]
  const done = useDB(d => s?.steps.map(st => st.done?.(d, state.t0) ?? false) ?? [], [state.scene, state.t0])
  useEffect(() => {
    if (!state.isOpen || !s?.target) return
    const t = setTimeout(() => { const el = document.querySelector(`[data-guide="${s.target}"]`); el?.classList.add('pulse-target'); setTimeout(() => el?.classList.remove('pulse-target'), 5000) }, 600)
    return () => clearTimeout(t)
  }, [state.isOpen, state.scene, route.path, s?.target])
  if (!state.isOpen || !s) return null
  const here = route.path === s.to.split('?')[0]
  return <aside className="guide" aria-label="Guided demonstration">
    <div className="guide-h"><div className="grow"><div className="eyebrow">Scene {state.scene + 1} of {SCENES.length} · Guided demo</div><div className="strong" style={{ fontSize: 14, marginTop: 2 }}>{s.title}</div></div><Btn size="xs" variant="ghost" icon="x" title="Close the guide" onClick={state.close} /></div>
    <div className="guide-b"><div className="story">{s.story}</div>
      <ol>{s.steps.map((st, i) => <li key={i} className={cx(done[i] && 'done')}>{done[i] && <Icon name="check" size={12} style={{ color: 'var(--ok)', marginRight: 4 }} />}{st.text}</li>)}</ol>
      {!here && <Btn variant="primary" size="sm" className="mt12" iconRight="chevron" onClick={() => navigate(s.to)}>Go to this scene</Btn>}
    </div>
    <div className="guide-f">
      <div className="row gap4">{SCENES.map((_, i) => <button key={i} onClick={() => { state.setScene(i); navigate(SCENES[i].to) }} aria-label={`Scene ${i + 1}`} style={{ width: i === state.scene ? 18 : 7, height: 7, borderRadius: 4, border: 0, padding: 0, cursor: 'pointer', background: i === state.scene ? 'var(--rust)' : 'var(--line-2)', transition: 'width .2s' }} />)}</div>
      <div className="row end gap4"><Btn size="sm" disabled={state.scene === 0} onClick={() => { state.setScene(state.scene - 1); navigate(SCENES[state.scene - 1].to) }}>Back</Btn>{state.scene < SCENES.length - 1 ? <Btn size="sm" variant="primary" onClick={() => { state.setScene(state.scene + 1); navigate(SCENES[state.scene + 1].to) }}>Next scene</Btn> : <Btn size="sm" variant="primary" onClick={state.close}>Finish</Btn>}</div>
    </div>
  </aside>
}
