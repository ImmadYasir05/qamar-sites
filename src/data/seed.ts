// Fictional demonstration dataset for Sahra Command.
// Public facts (retreat names, destinations and dates, Fajr Move Club locations and pass prices) were checked
// on sahraandsoul.com on 29 Dec 2026 and carry a `verification` note. Everything else (people, applications,
// payments, budgets, prices marked "demo") is invented for the client demonstration.
import type * as T from './types'
import { rng, uid } from '@/lib/ids'
import { addDays, today, zonedToISO, weekday, slugify, startOfMonth, endOfMonth, addMonths, ORG_TZ, toMinor, dateInTz } from '@/lib/format'

export const DEMO_VERSION = 5
export const VERIFIED_AT = '2026-12-29T07:49:00Z'
const SITE = 'sahraandsoul.com'

const FIRST = ['Amira', 'Layla', 'Sara', 'Hafsa', 'Maryam', 'Aisha', 'Zahra', 'Yasmin', 'Noura', 'Fatima', 'Safiya', 'Ruqayyah', 'Khadija', 'Asiya', 'Hana', 'Leena', 'Dina', 'Rahma', 'Inaya', 'Samira', 'Huda', 'Salma', 'Mariam', 'Iqra', 'Bushra', 'Nadia', 'Sumaya', 'Laila', 'Rania', 'Jannah', 'Aaliyah', 'Malak', 'Noor', 'Zara', 'Ilham', 'Habiba', 'Farah', 'Amal', 'Sana', 'Muna', 'Tasnim', 'Halima', 'Ayesha', 'Sadia', 'Nafisa', 'Rukhsar', 'Ameera', 'Lubna', 'Areej', 'Shifa']
const LAST = ['Rahman', 'Hassan', 'Yusuf', 'Siddiqui', 'Karim', 'Abdi', 'Chaudhry', 'Mansour', 'Haddad', 'Osman', 'Qureshi', 'Farouk', 'Bello', 'Nasser', 'Kamal', 'Saleh', 'Hussain', 'Ibrahim', 'Mahmoud', 'Shaikh', 'Daud', 'Aziz', 'Jaber', 'Latif', 'Omar', 'Sharif', 'Barakat', 'Hamid', 'Ismail', 'Noorani', 'Warsame', 'Diallo', 'Begum', 'Akhtar', 'Raza', 'Tahir', 'Ghani', 'Sultan', 'Bashir', 'Mirza']
const DMV = [['Alexandria', 'VA'], ['Falls Church', 'VA'], ['Annandale', 'VA'], ['McLean', 'VA'], ['Springfield', 'VA'], ['Fairfax', 'VA'], ['Arlington', 'VA'], ['Herndon', 'VA'], ['Woodbridge', 'VA'], ['Silver Spring', 'MD'], ['Germantown', 'MD'], ['Washington', 'DC'], ['Sterling', 'VA'], ['Burke', 'VA']] as const
const AWAY = [['Houston', 'TX'], ['Toronto', 'ON'], ['Chicago', 'IL'], ['London', 'UK'], ['Raleigh', 'NC'], ['Philadelphia', 'PA']] as const

export function createSeed(now = new Date()): T.DB {
  const R = rng(20261229)
  const T0 = today()
  const d = (n: number) => addDays(T0, n)
  // Never create activity in the future: anything that would land later today moves back a day.
  const at = (n: number, time = '10:00') => { const iso = zonedToISO(d(n), time); return n <= 0 && iso > now.toISOString() ? zonedToISO(d(n - 1), time) : iso }
  const usd = (n: number): T.Money => ({ amount: toMinor(n, 'USD'), currency: 'USD' })
  const nowISO = now.toISOString()

  // ---------------------------------------------------------------- org
  const divisions: T.Division[] = [
    { id: 'soul', name: 'Sahra & Soul', short: 'Soul', handle: '@sahraandsoul', description: 'Retreats, international travel, wellness and community events.', color: 'var(--div-soul)', confirmed: true },
    { id: 'strength', name: 'Sahra & Strength', short: 'Strength', handle: '@sahraandstrength', description: 'Personal training, coaching and Fajr Move Club.', color: 'var(--div-strength)', confirmed: true },
    { id: 'strikers', name: 'Soul Strikers FC', short: 'Strikers', handle: '@soulstrikersfc', description: 'Football, sports and community membership.', color: 'var(--div-strikers)', confirmed: false },
    { id: 'academy', name: 'Sahra Academy', short: 'Academy', handle: '@sahracademy', description: 'Educational experiences, teaching retreats and digital resources.', color: 'var(--div-academy)', confirmed: false },
  ]
  const ALL: T.Permission[] = ['contacts.read', 'contacts.write', 'contacts.export', 'contacts.import', 'contacts.delete', 'applications.read', 'applications.decide', 'applications.write', 'experiences.read', 'experiences.write', 'experiences.publish', 'participants.restricted', 'classes.checkin', 'classes.write', 'coaching.read', 'coaching.write', 'football.read', 'football.write', 'academy.read', 'academy.write', 'finance.read', 'finance.write', 'finance.export', 'marketing.read', 'marketing.write', 'website.read', 'website.publish', 'tasks.write', 'automations.manage', 'settings.manage', 'team.manage', 'demo.reset']
  const READ: T.Permission[] = ['contacts.read', 'applications.read', 'experiences.read', 'coaching.read', 'football.read', 'academy.read', 'marketing.read', 'website.read']
  const roles: T.Role[] = [
    { id: 'founder', name: 'Founder / organisation admin', description: 'Full access across every division, finance and settings.', permissions: ALL, divisions: 'all' },
    { id: 'division-manager', name: 'Division manager', description: 'Runs one division end to end. No organisation settings.', permissions: [...READ, 'contacts.write', 'applications.write', 'applications.decide', 'experiences.write', 'classes.checkin', 'classes.write', 'coaching.write', 'football.write', 'academy.write', 'marketing.write', 'tasks.write', 'finance.read'], divisions: ['strength'] },
    { id: 'retreat-coordinator', name: 'Retreat coordinator', description: 'Retreat applications, participants, itineraries and logistics.', permissions: [...READ, 'contacts.write', 'applications.write', 'experiences.write', 'participants.restricted', 'tasks.write'], divisions: ['soul'] },
    { id: 'training-coordinator', name: 'Training coordinator', description: 'Coaching clients, Fajr Move Club classes and check-in.', permissions: [...READ, 'contacts.write', 'classes.checkin', 'classes.write', 'coaching.write', 'tasks.write'], divisions: ['strength'] },
    { id: 'football-coordinator', name: 'Football coordinator', description: 'Soul Strikers members, sessions, attendance and equipment.', permissions: [...READ, 'contacts.write', 'football.write', 'classes.checkin', 'tasks.write'], divisions: ['strikers'] },
    { id: 'academy-manager', name: 'Academy manager', description: 'Resources, orders, entitlements and Academy experiences.', permissions: [...READ, 'academy.write', 'tasks.write', 'contacts.write'], divisions: ['academy'] },
    { id: 'marketing', name: 'Marketing team member', description: 'Campaigns, email drafts, social planning and website drafts. Cannot publish without approval.', permissions: [...READ, 'marketing.write', 'tasks.write'], divisions: 'all' },
    { id: 'finance', name: 'Finance manager', description: 'Payments, invoices, expenses and financial exports.', permissions: ['contacts.read', 'finance.read', 'finance.write', 'finance.export', 'experiences.read', 'tasks.write'], divisions: 'all' },
    { id: 'viewer', name: 'Read-only viewer', description: 'Can look but not change anything. No finance or restricted records.', permissions: READ, divisions: 'all' },
  ]
  const users: T.User[] = [
    { id: 'u_ameena', name: 'Ameena Pirzada', initials: 'AP', title: 'Founder', roleId: 'founder', email: 'founder@demo.sahracommand.app', fictional: false, tone: 'rust' },
    { id: 'u_noor', name: 'Noor Siddiqui', initials: 'NS', title: 'Retreat coordinator', roleId: 'retreat-coordinator', email: 'noor@demo.sahracommand.app', fictional: true, tone: 'olive' },
    { id: 'u_hana', name: 'Hana Rahim', initials: 'HR', title: 'Training coordinator', roleId: 'training-coordinator', email: 'hana@demo.sahracommand.app', fictional: true, tone: 'olive' },
    { id: 'u_sumayyah', name: 'Sumayyah Okafor', initials: 'SO', title: 'Football coordinator', roleId: 'football-coordinator', email: 'sumayyah@demo.sahracommand.app', fictional: true, tone: 'slate' },
    { id: 'u_zainab', name: 'Zainab Malik', initials: 'ZM', title: 'Academy manager', roleId: 'academy-manager', email: 'zainab@demo.sahracommand.app', fictional: true, tone: 'ochre' },
    { id: 'u_iman', name: 'Iman Haddad', initials: 'IH', title: 'Marketing', roleId: 'marketing', email: 'iman@demo.sahracommand.app', fictional: true, tone: 'rust' },
    { id: 'u_rania', name: 'Rania Qureshi', initials: 'RQ', title: 'Finance manager', roleId: 'finance', email: 'rania@demo.sahracommand.app', fictional: true, tone: 'stone' },
    { id: 'u_maryam', name: 'Maryam Ali', initials: 'MA', title: 'Advisor (read-only)', roleId: 'viewer', email: 'maryam@demo.sahracommand.app', fictional: true, tone: 'stone' },
  ]
  const facilitators: T.Facilitator[] = [
    { id: 'f_ameena', name: 'Ameena Pirzada', role: 'Founder and lead facilitator', fictional: false },
    { id: 'f_ustadha', name: 'Ustadha Hafsa Karim', role: 'Spiritual guide (demo)', fictional: true },
    { id: 'f_guide', name: 'Rashida Begum', role: 'Local partner, Cox\'s Bazar (demo)', fictional: true },
    { id: 'f_medic', name: 'Dr. Lina Farouk', role: 'Group first-aider (demo)', fictional: true },
    { id: 'f_hana', name: 'Hana Rahim', role: 'Movement coach (demo)', fictional: true },
  ]
  const locations: T.Location[] = [
    { id: 'loc_mic', name: 'Madina Islamic Center', address: 'Backlick Rd', city: 'Springfield, VA', kind: 'masjid', verified: true },
    { id: 'loc_mas', name: 'Muslim American Society', address: 'Esdall Rd', city: 'Annandale, VA', kind: 'masjid', verified: true },
    { id: 'loc_mcl', name: 'McLean Islamic Center', address: 'Jarrett Valley Dr', city: 'Vienna, VA', kind: 'masjid', verified: true },
    { id: 'loc_dah', name: 'Dar Al-Hijrah', address: 'Row St', city: 'Falls Church, VA', kind: 'masjid', verified: true },
    { id: 'loc_turf', name: 'Indoor turf (demo venue)', address: 'Venue to be confirmed', city: 'Fairfax, VA', kind: 'field', verified: false },
    { id: 'loc_studio', name: 'Training studio (demo)', address: 'Venue to be confirmed', city: 'Alexandria, VA', kind: 'studio', verified: false },
    { id: 'loc_online', name: 'Online (video call)', address: '', city: 'Online', kind: 'online', verified: false },
    { id: 'loc_greatfalls', name: 'Great Falls Park (demo)', address: 'Overlook trail', city: 'McLean, VA', kind: 'venue', verified: false },
    { id: 'loc_hall', name: 'Community hall (demo)', address: 'Venue to be confirmed', city: 'Falls Church, VA', kind: 'venue', verified: false },
    { id: 'loc_cox', name: "Cox's Bazar", address: '', city: "Cox's Bazar, Bangladesh", kind: 'destination', verified: true },
    { id: 'loc_makkah', name: 'Makkah and Madinah', address: '', city: 'Saudi Arabia', kind: 'destination', verified: true },
  ]

  // ---------------------------------------------------------------- contacts
  const contacts: T.Contact[] = []
  const usedNames = new Set<string>()
  const owners = ['u_ameena', 'u_noor', 'u_hana', 'u_sumayyah', 'u_zainab', 'u_iman']
  function mkContact(p: Partial<T.Contact> & { firstName: string; lastName: string }): T.Contact {
    const key = `${p.firstName} ${p.lastName}`; usedNames.add(key)
    const [city, region] = p.city ? [p.city, p.region ?? 'VA'] : R.chance(0.82) ? R.pick(DMV) : R.pick(AWAY)
    const created = p.createdAt ?? at(-R.int(20, 420))
    const c: T.Contact = {
      id: p.id ?? uid('con'), firstName: p.firstName, lastName: p.lastName,
      email: p.email ?? `${p.firstName}.${p.lastName}`.toLowerCase().replace(/[^a-z.]/g, '') + '@example.com',
      phone: p.phone ?? `(555) ${String(100 + contacts.length).padStart(3, '0')}-01${String(contacts.length % 100).padStart(2, '0')}`,
      city, region, divisions: p.divisions ?? ['soul'], tags: p.tags ?? [], ownerId: p.ownerId ?? R.pick(owners),
      source: p.source ?? R.pick(['website', 'instagram', 'referral', 'event', 'jotform', 'google-forms', 'whatsapp'] as const),
      communityMember: p.communityMember ?? R.chance(0.7), newsletter: p.newsletter ?? R.chance(0.75),
      consent: p.consent ?? { marketingEmail: R.chance(0.8), whatsapp: R.chance(0.65), sms: R.chance(0.2), updatedAt: created, source: 'Newsletter form (demo)', unsubscribed: false },
      status: p.status ?? 'active', createdAt: created, lastActivityAt: p.lastActivityAt ?? created, duplicateOf: p.duplicateOf,
    }
    if (!c.newsletter) c.consent.marketingEmail = false
    contacts.push(c); return c
  }
  // Story characters (fictional)
  const layla = mkContact({ id: 'con_layla', firstName: 'Layla', lastName: 'Rahman', city: 'Falls Church', region: 'VA', divisions: ['soul', 'strength', 'academy'], tags: ['founding member', 'retreat alumna'], ownerId: 'u_noor', source: 'instagram', communityMember: true, newsletter: true, createdAt: zonedToISO('2026-09-08', '20:14'), consent: { marketingEmail: true, whatsapp: true, sms: false, updatedAt: zonedToISO('2026-09-08', '20:14'), source: 'Newsletter form (demo)', unsubscribed: false } })
  const amira = mkContact({ id: 'con_amira', firstName: 'Amira', lastName: 'Hassan', city: 'Annandale', region: 'VA', divisions: ['soul', 'strength'], tags: ['volunteer interest'], ownerId: 'u_noor', source: 'website', communityMember: true, newsletter: true, createdAt: zonedToISO('2026-07-14', '09:30') })
  const sara = mkContact({ id: 'con_sara', firstName: 'Sara', lastName: 'Yusuf', city: 'Springfield', region: 'VA', divisions: ['strength'], tags: ['fajr regular'], ownerId: 'u_hana', source: 'event', communityMember: true, newsletter: true, createdAt: zonedToISO('2026-10-03', '07:40') })
  const hafsaS = mkContact({ id: 'con_hafsa', firstName: 'Hafsa', lastName: 'Siddiqui', city: 'Herndon', region: 'VA', divisions: ['strikers', 'strength'], tags: ['team captain'], ownerId: 'u_sumayyah', source: 'referral', communityMember: true, newsletter: true })
  const zahraK = mkContact({ id: 'con_zahra', firstName: 'Zahra', lastName: 'Karim', city: 'Toronto', region: 'ON', divisions: ['academy', 'soul'], tags: ['educator'], ownerId: 'u_zainab', source: 'instagram', communityMember: true, newsletter: true })
  // Duplicate example for duplicate detection
  mkContact({ id: 'con_layla_dup', firstName: 'Layla', lastName: 'Rahman', email: 'layla.r@example.com', city: 'Falls Church', region: 'VA', divisions: ['soul'], tags: [], ownerId: 'u_iman', source: 'google-forms', communityMember: false, newsletter: false, createdAt: zonedToISO('2026-11-20', '12:00'), duplicateOf: 'con_layla', consent: { marketingEmail: false, whatsapp: false, sms: false, updatedAt: zonedToISO('2026-11-20', '12:00'), source: 'Google Form import (demo)', unsubscribed: false } })
  for (let i = 0; i < 150; i++) {
    let f: string, l: string
    do { f = R.pick(FIRST); l = R.pick(LAST) } while (usedNames.has(`${f} ${l}`))
    const divs = R.sample(['soul', 'soul', 'strength', 'strength', 'strikers', 'academy'] as T.DivisionId[], R.int(1, 2))
    mkContact({ firstName: f, lastName: l, divisions: [...new Set(divs)], tags: R.chance(0.3) ? [R.pick(['retreat alumna', 'fajr regular', 'volunteer interest', 'educator', 'parent', 'student', 'referrer', 'vip'])] : [] })
  }
  contacts[contacts.length - 1].status = 'archived'
  contacts[contacts.length - 2].status = 'archived'
  contacts[contacts.length - 3].consent.unsubscribed = true; contacts[contacts.length - 3].consent.marketingEmail = false
  const pool = contacts.filter(c => !c.duplicateOf && c.status === 'active' && !['con_layla', 'con_amira', 'con_sara', 'con_hafsa', 'con_zahra'].includes(c.id))
  const take = (() => { let i = 0; return (n: number) => { const out: T.Contact[] = []; for (let k = 0; k < n; k++) out.push(pool[(i++) % pool.length]); return out } })()
  const addDiv = (c: T.Contact, dv: T.DivisionId) => { if (!c.divisions.includes(dv)) c.divisions.push(dv) }

  // ---------------------------------------------------------------- experiences
  const V = (fields: string[], note: string): T.Verification => ({ verified: true, fields, source: `${SITE}/retreats`, checkedAt: VERIFIED_AT, note })
  const DEMO: T.Verification = { verified: false, fields: [], note: 'Fictional demonstration experience.' }
  const base = { createdAt: at(-120), updatedAt: at(-6), itineraryStatus: 'draft' as const, waitlistEnabled: true, isFree: false, facilitatorIds: ['f_ameena'], leadId: 'u_noor' }
  const experiences: T.Experience[] = [
    { ...base, id: 'exp_bangladesh', type: 'retreat', division: 'soul', title: 'Uplift Our Ummah: Bangladesh Retreat', slug: 'uplift-our-ummah-bangladesh', status: 'published', category: 'Volunteer retreat', destination: "Cox's Bazar, Bangladesh", locationId: 'loc_cox', timezone: 'Asia/Dhaka', startDate: '2027-03-20', endDate: '2027-04-03', capacity: 16, applicationRequired: true, applicationDeadline: '2027-01-31', price: usd(2450), deposit: usd(500), summary: 'A volunteer retreat in Cox\'s Bazar with an intentionally small group of women: service, sisterhood and reflection.', description: 'Uplift Our Ummah is a volunteer retreat to Cox\'s Bazar, Bangladesh. Days are spent in service alongside local partners, with time for worship, reflection and the coast. The group is intentionally limited so every sister is known by name.\n\nParticipants pay the Bangladesh visa fee themselves; the public page estimates about $160 per person, varying by passport country.', facilitatorIds: ['f_ameena', 'f_guide', 'f_medic'], verification: V(['title', 'destination', 'dates', 'visa fee estimate'], 'Title, destination and dates (Mar 20 – Apr 3, 2027) are from the public retreats page. Capacity, price, deposit and deadline are demo values: the page does not publish them.'), tone: 'soul', itineraryStatus: 'draft' },
    { ...base, id: 'exp_umrah', type: 'retreat', division: 'soul', title: 'Umrah 2027: Back to the Beginning', slug: 'umrah-2027-back-to-the-beginning', status: 'published', category: 'Spiritual journey', destination: 'Makkah and Madinah, Saudi Arabia', locationId: 'loc_makkah', timezone: 'Asia/Riyadh', startDate: '2027-01-15', endDate: '2027-01-25', capacity: 20, applicationRequired: true, price: usd(4200), deposit: usd(1000), summary: 'Five nights in Makkah and five in Madinah with an intimate group of sisters.', description: 'A return to the beginning: five nights in Makkah and five nights in Madinah, travelling as an intimate group with daily reminders, guided ziyarah and time for personal worship.', publicStatusLabel: 'Sold out', facilitatorIds: ['f_ameena', 'f_ustadha'], verification: V(['title', 'destinations', 'dates', 'nights per city', 'sold-out status'], 'Title, Jan 15–25, 2027, 5 nights in each city and the "Sold out" status are from the public retreats page. Capacity and price are demo values.'), tone: 'soul', itineraryStatus: 'published', waitlistEnabled: true },
    { ...base, id: 'exp_bloom', type: 'retreat', division: 'soul', title: 'Imaan in Bloom', slug: 'imaan-in-bloom', status: 'completed', category: 'Weekend retreat', destination: 'West Virginia', timezone: ORG_TZ, startDate: '2026-04-17', endDate: '2026-04-19', capacity: 18, applicationRequired: true, price: usd(395), summary: 'A spring weekend retreat in West Virginia.', description: 'A spring weekend in West Virginia.', verification: V(['title', 'destination', 'month'], 'Listed under past retreats as April 2026. The exact days are placeholders.'), tone: 'soul' },
    { ...base, id: 'exp_malaysia', type: 'retreat', division: 'soul', title: 'Rooted & Rising', slug: 'rooted-and-rising', status: 'completed', category: 'International retreat', destination: 'Malaysia', timezone: 'Asia/Kuala_Lumpur', startDate: '2026-07-06', endDate: '2026-07-14', capacity: 14, applicationRequired: true, price: usd(2900), summary: 'An international retreat in Malaysia.', description: 'An international retreat in Malaysia.', verification: V(['title', 'destination', 'month'], 'Listed under past retreats as July 2026. The exact days are placeholders.'), tone: 'soul' },
    { ...base, id: 'exp_farm_sep', type: 'event', division: 'soul', title: 'A Day at the Farm', slug: 'a-day-at-the-farm-september', status: 'completed', category: 'Day retreat', destination: 'Sumerduck, VA', timezone: ORG_TZ, startDate: '2026-09-19', endDate: '2026-09-19', capacity: 30, applicationRequired: false, price: usd(65), summary: 'A day on the farm in Sumerduck.', description: 'A day on the farm.', verification: V(['title', 'destination', 'month'], 'Listed under past retreats as September 2026. The exact day is a placeholder.'), tone: 'soul' },
    { ...base, id: 'exp_farm_oct', type: 'event', division: 'soul', title: 'A Day at the Farm', slug: 'a-day-at-the-farm-october', status: 'completed', category: 'Day retreat', destination: 'Sumerduck, VA', timezone: ORG_TZ, startDate: '2026-10-10', endDate: '2026-10-10', capacity: 30, applicationRequired: false, price: usd(65), summary: 'A day on the farm in Sumerduck.', description: 'A day on the farm.', verification: V(['title', 'destination', 'month'], 'Listed under past retreats as October 2026. The exact day is a placeholder.'), tone: 'soul' },
    { ...base, id: 'exp_appalachia', type: 'retreat', division: 'soul', title: 'Autumn in the Appalachians', slug: 'autumn-in-the-appalachians', status: 'completed', category: 'Weekend retreat', destination: 'Virginia', timezone: ORG_TZ, startDate: '2026-10-23', endDate: '2026-10-25', capacity: 20, applicationRequired: true, price: usd(425), summary: 'An autumn weekend in the Virginia mountains.', description: 'An autumn weekend in the mountains.', verification: V(['title', 'destination', 'month'], 'Listed under past retreats as October 2026. The exact days are placeholders.'), tone: 'soul' },
    { ...base, id: 'exp_shenandoah', type: 'retreat', division: 'soul', title: 'Spring Hike & Halaqa: Shenandoah', slug: 'spring-hike-and-halaqa-shenandoah', status: 'draft', category: 'Weekend retreat', destination: 'Shenandoah Valley, VA', timezone: ORG_TZ, startDate: '2027-05-14', endDate: '2027-05-16', capacity: 18, applicationRequired: true, applicationDeadline: '2027-04-10', price: usd(445), deposit: usd(100), summary: 'Two days of trails, tafsir circles and starry nights in the valley.', description: 'A weekend of trail walking at sunrise, halaqa by the fire and long talks under a wide sky. Draft copy for the demonstration.', verification: DEMO, tone: 'soul', leadId: 'u_noor' },
    { ...base, id: 'evt_sunrise', type: 'event', division: 'soul', title: 'Winter Sunrise Walk', slug: 'winter-sunrise-walk', status: 'published', category: 'Community walk', destination: 'Great Falls Park, VA', locationId: 'loc_greatfalls', timezone: ORG_TZ, startDate: d(19), endDate: d(19), startTime: '07:15', endTime: '09:30', capacity: 40, applicationRequired: false, isFree: true, summary: 'Fajr, then a slow sunrise walk along the overlook trail. Free, sisters only.', description: 'Meet after Fajr for a slow sunrise walk, hot drinks and a short reminder at the overlook.', verification: DEMO, tone: 'soul', leadId: 'u_noor' },
    { ...base, id: 'evt_ramadan_circle', type: 'event', division: 'soul', title: 'Ramadan Prep Circle', slug: 'ramadan-prep-circle', status: 'published', category: 'Workshop', destination: 'Falls Church, VA', locationId: 'loc_hall', timezone: ORG_TZ, startDate: d(33), endDate: d(33), startTime: '18:30', endTime: '20:30', capacity: 50, applicationRequired: false, price: usd(15), summary: 'Intentions, a simple plan and a journal page before the month begins.', description: 'An evening to set intentions for Ramadan together, with a simple planning sheet and dinner.', verification: DEMO, tone: 'soul', leadId: 'u_ameena' },
    { ...base, id: 'evt_iftar', type: 'event', division: 'soul', title: 'Community Iftar & Open Mic', slug: 'community-iftar-open-mic', status: 'draft', category: 'Community', destination: 'Falls Church, VA', locationId: 'loc_hall', timezone: ORG_TZ, startDate: '2027-02-20', endDate: '2027-02-20', startTime: '17:15', endTime: '20:00', capacity: 80, applicationRequired: false, price: usd(25), summary: 'Iftar with the whole community and an open mic for poetry and reflections.', description: 'Draft event for the demonstration.', verification: DEMO, tone: 'soul', leadId: 'u_iman' },
    { ...base, id: 'evt_rajab', type: 'event', division: 'soul', title: 'Rajab Renewal Hammam Retreat', slug: 'rajab-renewal-hammam-retreat', status: 'completed', category: 'Day retreat', destination: 'Northern Virginia', timezone: ORG_TZ, startDate: '2026-12-19', endDate: '2026-12-19', capacity: 24, applicationRequired: false, price: usd(120), summary: 'A day of renewal for the month of Rajab.', description: 'A day of renewal for Rajab.', verification: { verified: false, fields: ['title', 'date'], note: 'Taken from the earlier Sahra & Soul site build (held Dec 19). Not re-checked against the live site.' }, tone: 'soul' },
    { ...base, id: 'exp_teaching', type: 'academy', division: 'academy', title: 'Teaching Retreat: Little Hearts, Big Questions', slug: 'teaching-retreat-little-hearts', status: 'draft', category: 'Teaching retreat', destination: 'Virginia (venue to be confirmed)', timezone: ORG_TZ, startDate: '2027-07-09', endDate: '2027-07-11', capacity: 15, applicationRequired: true, applicationDeadline: '2027-05-31', price: usd(375), deposit: usd(75), summary: 'A weekend for weekend-school teachers and parents: lesson design, storytelling and classroom adab.', description: 'An unconfirmed Academy offering for the demonstration. The founder has not confirmed Academy experiences yet.', leadId: 'u_zainab', facilitatorIds: ['f_ameena'], verification: { verified: false, fields: [], note: 'Unconfirmed Academy offering. Shown only to demonstrate the workflow.' }, tone: 'academy' },
  ]

  // ---------------------------------------------------------------- itinerary (Umrah published, Bangladesh draft)
  const itineraryDays: T.ItineraryDay[] = []
  const activities: T.ActivityBlock[] = []
  function plan(expId: string, start: string, days: { title: string; blocks: [string, string, string, string, T.ActivityBlock['kind'], string?, string?][] }[]) {
    days.forEach((day, i) => {
      const id = `day_${expId}_${i}`
      itineraryDays.push({ id, experienceId: expId, dayIndex: i, date: addDays(start, i), title: day.title })
      day.blocks.forEach(([s, e, title, loc, kind, pub, internal], j) => activities.push({ id: `act_${expId}_${i}_${j}`, dayId: id, experienceId: expId, order: j, start: s, end: e, title, location: loc, kind, description: '', facilitatorId: kind === 'learning' || kind === 'worship' ? 'f_ameena' : undefined, publicNote: pub ?? '', internalNote: internal ?? '' }))
    })
  }
  plan('exp_bangladesh', '2027-03-20', [
    { title: 'Arrival in Dhaka', blocks: [['14:00', '17:00', 'Airport welcome and transfer', 'Dhaka airport', 'travel', 'Look for the Sahra & Soul sign at arrivals.', 'Confirm driver names 48h before (demo).'], ['19:30', '21:00', 'Welcome dinner and circle', 'Hotel (demo)', 'meal', 'Light dinner and introductions.']] },
    { title: 'Flight to Cox\'s Bazar', blocks: [['08:00', '10:30', 'Domestic flight', 'Dhaka → Cox\'s Bazar', 'travel', 'Hand luggage limits apply.', 'Group booking ref held by Noor (demo).'], ['16:00', '17:30', 'Orientation with local partners', 'Partner centre (demo)', 'learning', 'What service will look like this week.', 'Partner briefing pack v2 in Documents.']] },
    { title: 'Service day', blocks: [['05:15', '06:00', 'Fajr and morning reminder', 'Guesthouse (demo)', 'worship'], ['09:00', '13:00', 'Service with partner programme', 'Partner centre (demo)', 'service', 'Wear the provided volunteer top.', 'Max 8 per group; split into two.'], ['17:30', '19:00', 'Sunset on Inani beach', 'Inani beach', 'rest', 'Optional walk.']] },
    { title: 'Service day', blocks: [['09:00', '13:00', 'Service with partner programme', 'Partner centre (demo)', 'service'], ['15:00', '16:30', 'Reflection journalling', 'Guesthouse (demo)', 'learning', 'Bring your journal.']] },
    { title: 'Rest and reflection', blocks: [['10:00', '12:00', 'Halaqa: Service as worship', 'Guesthouse (demo)', 'learning'], ['14:00', '18:00', 'Free afternoon', 'Cox\'s Bazar', 'rest', 'Optional market visit.']] },
  ])
  plan('exp_umrah', '2027-01-15', [
    { title: 'Arrive in Jeddah, travel to Makkah', blocks: [['13:00', '17:00', 'Arrival and transfer to Makkah', 'Jeddah → Makkah', 'travel', 'Enter ihram before the miqat as briefed.', 'Coach confirmed with provider (demo).'], ['22:00', '01:00', 'Perform Umrah together', 'Masjid al-Haram', 'worship', 'We walk together; stay with your buddy.']] },
    { title: 'Makkah', blocks: [['10:00', '11:00', 'Reminder: Back to the beginning', 'Hotel lounge (demo)', 'learning'], ['16:00', '18:00', 'Guided ziyarah', 'Makkah', 'activity', 'Comfortable shoes.']] },
    { title: 'Makkah', blocks: [['10:00', '11:00', 'Seerah circle', 'Hotel lounge (demo)', 'learning']] },
  ])

  // ---------------------------------------------------------------- applications & participants
  const applications: T.Application[] = []
  const participants: T.Participant[] = []
  const history = (to: T.ApplicationStatus, submitted: string, by = 'u_noor'): T.StatusChange[] => {
    const h: T.StatusChange[] = [{ from: null, to: 'new', at: submitted, by: 'system' }]
    if (to === 'new') return h
    h.push({ from: 'new', to: 'under-review', at: new Date(new Date(submitted).getTime() + 86400000).toISOString(), by })
    if (to !== 'under-review') h.push({ from: 'under-review', to, at: new Date(new Date(submitted).getTime() + 3 * 86400000).toISOString(), by: to === 'accepted' || to === 'declined' ? 'u_ameena' : by })
    return h
  }
  let appSeq = 1041
  const retreatQs = (exp: string, c: T.Contact, extra: string) => [
    { q: 'Which experience are you applying for?', a: experiences.find(e => e.id === exp)!.title },
    { q: 'Where are you based?', a: `${c.city}, ${c.region}` },
    { q: 'Have you travelled with Sahra & Soul before?', a: R.pick(['Yes, once', 'Not yet', 'Yes, twice']) },
    { q: 'Why does this experience call to you?', a: extra },
    { q: 'Is there anything we should know to support you well?', a: R.pick(['Nothing for now.', 'I would prefer a roommate I know if possible.', 'I am a slower walker, but excited!', 'First international trip on my own.']) },
    { q: 'How did you hear about it?', a: R.pick(['Instagram', 'A friend', 'Newsletter', 'WhatsApp community']) },
  ]
  const why = ['I have wanted to serve on a trip like this for years and want to do it with sisters who share my values.', 'After my last retreat I promised myself I would come back for something bigger.', 'I work with refugees here and want to learn from people doing the work there.', 'I want to step out of my comfort zone and give my time, not just money.', 'My mother is from Chattogram and I want to reconnect with that side of my family\'s story.']
  const mkApp = (p: Partial<T.Application> & { contactId: string; kind: T.ApplicationKind; status: T.ApplicationStatus; division: T.DivisionId }) => {
    const submitted = p.submittedAt ?? at(-R.int(2, 40), '21:10')
    const a: T.Application = { id: p.id ?? uid('app'), ref: `APP-${appSeq++}`, kind: p.kind, contactId: p.contactId, experienceId: p.experienceId, division: p.division, status: p.status, reviewerId: p.reviewerId ?? (p.status === 'new' ? undefined : 'u_noor'), submittedAt: submitted, followUpDue: p.followUpDue, answers: p.answers ?? [], source: p.source ?? R.pick(['website', 'jotform', 'jotform', 'google-forms']), history: p.history ?? history(p.status, submitted), priority: p.priority ?? 'normal' }
    applications.push(a); return a
  }
  const checklistFor = (exp: string, done = 0): T.ChecklistItem[] => {
    const items = exp === 'exp_umrah'
      ? ['Welcome information sent', 'Deposit received', 'Participant instructions reviewed', 'Travel details confirmed (secure workflow)', 'Balance received', 'Pre-departure guidance provided']
      : ['Welcome information sent', 'Deposit received', 'Participant instructions reviewed', 'Visa guidance shared', 'Balance received', 'Pre-retreat guidance provided']
    return items.map((label, i) => ({ key: slugify(label), label, done: i < done, doneAt: i < done ? at(-10 + i) : undefined }))
  }
  // Bangladesh pipeline
  const bdAccepted = take(7)
  bdAccepted.forEach((c, i) => {
    addDiv(c, 'soul')
    const a = mkApp({ contactId: c.id, kind: 'retreat', experienceId: 'exp_bangladesh', division: 'soul', status: 'accepted', answers: retreatQs('exp_bangladesh', c, R.pick(why)), submittedAt: at(-40 + i * 2, '20:00') })
    participants.push({ id: uid('par'), experienceId: 'exp_bangladesh', contactId: c.id, applicationId: a.id, status: i < 5 ? 'confirmed' : 'pending-payment', checklist: checklistFor('exp_bangladesh', i < 5 ? 3 : 1), transportIds: [], joinedAt: a.history.at(-1)!.at, portalAccess: i < 5 ? 'active' : 'invited' })
  })
  mkApp({ id: 'app_amira', contactId: amira.id, kind: 'retreat', experienceId: 'exp_bangladesh', division: 'soul', status: 'under-review', reviewerId: 'u_noor', submittedAt: at(-3, '21:42'), followUpDue: d(2), priority: 'high', source: 'website', answers: retreatQs('exp_bangladesh', amira, 'I volunteer with a refugee resettlement group in Annandale and have wanted to serve in Cox\'s Bazar since I first read about the camps. I would love to do it alongside sisters.') })
  take(4).forEach(c => mkApp({ contactId: c.id, kind: 'retreat', experienceId: 'exp_bangladesh', division: 'soul', status: 'new', submittedAt: at(-R.int(0, 2), '22:05'), answers: retreatQs('exp_bangladesh', c, R.pick(why)) }))
  take(3).forEach(c => mkApp({ contactId: c.id, kind: 'retreat', experienceId: 'exp_bangladesh', division: 'soul', status: 'under-review', followUpDue: d(R.int(1, 5)), answers: retreatQs('exp_bangladesh', c, R.pick(why)) }))
  take(2).forEach(c => mkApp({ contactId: c.id, kind: 'retreat', experienceId: 'exp_bangladesh', division: 'soul', status: 'info-requested', followUpDue: d(R.int(-1, 3)), answers: retreatQs('exp_bangladesh', c, R.pick(why)) }))
  take(1).forEach(c => mkApp({ contactId: c.id, kind: 'retreat', experienceId: 'exp_bangladesh', division: 'soul', status: 'waitlisted', answers: retreatQs('exp_bangladesh', c, R.pick(why)) }))
  take(1).forEach(c => mkApp({ contactId: c.id, kind: 'retreat', experienceId: 'exp_bangladesh', division: 'soul', status: 'withdrawn', answers: retreatQs('exp_bangladesh', c, R.pick(why)) }))
  // Umrah: full (sold out)
  const umrahPeople = take(20)
  umrahPeople.forEach((c, i) => {
    addDiv(c, 'soul')
    const a = mkApp({ contactId: c.id, kind: 'retreat', experienceId: 'exp_umrah', division: 'soul', status: 'accepted', submittedAt: at(-150 + i * 3, '19:30'), answers: retreatQs('exp_umrah', c, 'To return to Allah with intention, with a group of women who will hold me to it.') })
    participants.push({ id: uid('par'), experienceId: 'exp_umrah', contactId: c.id, applicationId: a.id, status: i < 16 ? 'confirmed' : 'pending-payment', checklist: checklistFor('exp_umrah', i < 16 ? R.int(3, 6) : 2), transportIds: [], joinedAt: a.history.at(-1)!.at, portalAccess: 'active' })
  })
  take(3).forEach(c => mkApp({ contactId: c.id, kind: 'retreat', experienceId: 'exp_umrah', division: 'soul', status: 'waitlisted', submittedAt: at(-R.int(20, 50)), answers: retreatQs('exp_umrah', c, 'I missed the first round and would love a place if one opens.') }))
  // Past retreat: Layla attended Appalachians, Malaysia etc.
  const appalachia = [layla, ...take(15)]
  appalachia.forEach((c, i) => {
    const a = mkApp({ contactId: c.id, kind: 'retreat', experienceId: 'exp_appalachia', division: 'soul', status: 'accepted', submittedAt: zonedToISO('2026-09-' + String(10 + (i % 15)).padStart(2, '0'), '20:00'), answers: retreatQs('exp_appalachia', c, 'I need a weekend to breathe and reconnect.') })
    participants.push({ id: uid('par'), experienceId: 'exp_appalachia', contactId: c.id, applicationId: a.id, status: 'attended', checklist: checklistFor('exp_appalachia', 6), transportIds: [], joinedAt: a.history.at(-1)!.at, portalAccess: 'none' })
  })
  ;[['exp_bloom', 16], ['exp_malaysia', 12]].forEach(([id, n]) => take(n as number).forEach(c => participants.push({ id: uid('par'), experienceId: id as string, contactId: c.id, status: 'attended', checklist: checklistFor(id as string, 6), transportIds: [], joinedAt: at(-200), portalAccess: 'none' })))
  // Academy teaching retreat + Layla's interest
  mkApp({ id: 'app_layla_academy', contactId: layla.id, kind: 'academy', experienceId: 'exp_teaching', division: 'academy', status: 'new', submittedAt: at(-1, '21:05'), source: 'website', answers: [{ q: 'Which Academy experience interests you?', a: 'Teaching Retreat: Little Hearts, Big Questions' }, { q: 'Do you teach now?', a: 'I help with my masjid\'s Sunday school, ages 6–8.' }, { q: 'What would you like to take away?', a: 'Better ways to tell seerah stories to little ones.' }] })
  take(2).forEach(c => { addDiv(c, 'academy'); mkApp({ contactId: c.id, kind: 'academy', experienceId: 'exp_teaching', division: 'academy', status: 'under-review', answers: [{ q: 'Do you teach now?', a: 'Weekend school, ages 9–12.' }] }) })
  // Training + football applications + general enquiries
  take(3).forEach((c, i) => { addDiv(c, 'strength'); mkApp({ contactId: c.id, kind: 'training', division: 'strength', status: (['new', 'under-review', 'accepted'] as const)[i], reviewerId: 'u_hana', answers: [{ q: 'What are your goals?', a: R.pick(['Build strength and consistency.', 'Feel confident lifting.', 'Train for a hiking retreat.']) }, { q: 'How many days a week can you train?', a: R.pick(['2', '3', '4']) }, { q: 'Preferred check-in day', a: R.pick(['Sunday', 'Monday', 'Thursday']) }] }) })
  take(3).forEach((c, i) => { addDiv(c, 'strikers'); mkApp({ contactId: c.id, kind: 'football', division: 'strikers', status: (['new', 'new', 'under-review'] as const)[i], reviewerId: 'u_sumayyah', answers: [{ q: 'Experience level', a: R.pick(['Never played', 'Played in school', 'Play casually']) }, { q: 'Position (if any)', a: R.pick(['Not sure', 'Midfield', 'Defence', 'Goal']) }, { q: 'Confirm you are 18 or over', a: 'Yes' }] }) })
  take(2).forEach(c => mkApp({ contactId: c.id, kind: 'enquiry', division: 'soul', status: 'new', answers: [{ q: 'Message', a: 'Do you run anything for sisters in their 50s? I would love to join a retreat.' }] }))

  // Partial submissions (started on the public site, not finished)
  const partials: T.PartialSubmission[] = [
    { id: 'par_p1', formKey: 'retreat-application', name: 'Yasmin Abdi', email: 'yasmin.abdi@example.com', step: 2, totalSteps: 4, answers: { experience: 'Uplift Our Ummah: Bangladesh Retreat', city: 'Silver Spring, MD', travelled: 'Not yet' }, startedAt: at(-1, '22:40'), updatedAt: at(-1, '22:46'), status: 'in-progress' },
    { id: 'par_p2', formKey: 'retreat-application', name: 'Dina Mansour', email: 'dina.mansour@example.com', step: 3, totalSteps: 4, answers: { experience: 'Uplift Our Ummah: Bangladesh Retreat', city: 'Fairfax, VA', travelled: 'Yes, once', why: 'I want to give back after a hard year.' }, startedAt: at(-4, '20:10'), updatedAt: at(-4, '20:31'), status: 'abandoned' },
    { id: 'par_p3', formKey: 'football-registration', name: 'Inaya Daud', email: 'inaya.daud@example.com', step: 1, totalSteps: 3, answers: { level: 'Never played' }, startedAt: at(-2, '18:02'), updatedAt: at(-2, '18:03'), status: 'abandoned' },
    { id: 'par_p4', formKey: 'training-application', name: 'Salma Jaber', email: 'salma.jaber@example.com', step: 2, totalSteps: 3, answers: { goals: 'Get stronger after having my second baby (cleared by my doctor).', days: '3' }, startedAt: at(0, '06:10'), updatedAt: at(0, '06:14'), status: 'in-progress' },
    { id: 'par_p5', formKey: 'academy-interest', email: 'teacher.huda@example.com', step: 1, totalSteps: 2, answers: { interest: 'Teaching retreat' }, startedAt: at(-6, '13:00'), updatedAt: at(-6, '13:01'), status: 'abandoned' },
  ]

  // ---------------------------------------------------------------- rooms & transport (Umrah)
  const rooms: T.Room[] = []
  const transports: T.Transport[] = []
  const umrahPar = participants.filter(p => p.experienceId === 'exp_umrah')
  ;['Makkah hotel (demo)', 'Madinah hotel (demo)'].forEach((prop, pi) => {
    for (let r = 0; r < 6; r++) rooms.push({ id: `room_${pi}_${r}`, experienceId: 'exp_umrah', property: prop, name: `Room ${pi ? 'M' : 'K'}${r + 1}`, capacity: r < 2 ? 3 : 4, notes: r === 0 ? 'Facilitators (demo)' : '' })
  })
  umrahPar.forEach((p, i) => { if (i < 18) p.roomId = `room_0_${1 + Math.floor(i / 4) % 5}` })
  const bdPar = participants.filter(p => p.experienceId === 'exp_bangladesh')
  ;['Guesthouse (demo)'].forEach(prop => { for (let r = 0; r < 5; r++) rooms.push({ id: `room_bd_${r}`, experienceId: 'exp_bangladesh', property: prop, name: `Room ${r + 1}`, capacity: r === 0 ? 2 : 4, notes: '' }) })
  bdPar.slice(0, 4).forEach((p, i) => p.roomId = `room_bd_${1 + Math.floor(i / 2)}`)
  transports.push(
    { id: 'tr_um1', experienceId: 'exp_umrah', label: 'Group flight IAD → JED (demo)', provider: 'Airline to be confirmed', mode: 'flight', departAt: zonedToISO('2027-01-14', '18:30'), arriveAt: zonedToISO('2027-01-15', '13:00', 'Asia/Riyadh'), from: 'Washington Dulles', to: 'Jeddah', seats: 20, participantIds: umrahPar.slice(0, 15).map(p => p.id), notes: 'Five participants booking their own flights (demo).' },
    { id: 'tr_um2', experienceId: 'exp_umrah', label: 'Coach Jeddah → Makkah', provider: 'Ground transport partner (demo)', mode: 'coach', departAt: zonedToISO('2027-01-15', '14:30', 'Asia/Riyadh'), arriveAt: zonedToISO('2027-01-15', '16:30', 'Asia/Riyadh'), from: 'Jeddah airport', to: 'Makkah hotel', seats: 25, participantIds: umrahPar.map(p => p.id), notes: '' },
    { id: 'tr_um3', experienceId: 'exp_umrah', label: 'Train Makkah → Madinah', provider: 'Haramain train (demo booking)', mode: 'train', departAt: zonedToISO('2027-01-20', '11:00', 'Asia/Riyadh'), arriveAt: zonedToISO('2027-01-20', '13:30', 'Asia/Riyadh'), from: 'Makkah', to: 'Madinah', seats: 22, participantIds: umrahPar.slice(0, 12).map(p => p.id), notes: 'Tickets open 30 days before (demo).' },
    { id: 'tr_bd1', experienceId: 'exp_bangladesh', label: 'Domestic flight DAC → CXB (demo)', provider: 'Airline to be confirmed', mode: 'flight', departAt: zonedToISO('2027-03-21', '08:00', 'Asia/Dhaka'), arriveAt: zonedToISO('2027-03-21', '09:05', 'Asia/Dhaka'), from: 'Dhaka', to: "Cox's Bazar", seats: 16, participantIds: bdPar.slice(0, 5).map(p => p.id), notes: '' },
  )
  umrahPar.forEach(p => p.transportIds = transports.filter(t => t.participantIds.includes(p.id)).map(t => t.id))
  bdPar.forEach(p => p.transportIds = transports.filter(t => t.participantIds.includes(p.id)).map(t => t.id))

  // ---------------------------------------------------------------- Fajr Move Club
  const passTypes: T.PassType[] = [
    { id: 'pt_daily', name: 'Daily class pass', price: usd(20), credits: 1, validity: 'day', validityDays: 1, eligibleLocationIds: 'all', active: true, description: 'Valid for 1 class, any location or date.', note: 'Listed at $20 on the Fajr Move Club page (checked Dec 29, 2026). Confirm terms before production.' },
    { id: 'pt_weekly', name: 'Weekly class pass', price: usd(60), credits: 4, validity: 'week', validityDays: 7, eligibleLocationIds: 'all', active: true, description: 'Up to 4 classes, any locations or dates.', note: 'Listed at $60 for up to 4 classes (checked Dec 29, 2026). The 7-day window is a demo rule to confirm.' },
    { id: 'pt_unlimited', name: 'Unlimited monthly pass', price: usd(100), credits: null, validity: 'calendar-month', eligibleLocationIds: 'all', active: true, description: 'All classes held within the calendar month.', note: 'Listed at $100, valid for classes held in the month (checked Dec 29, 2026).' },
  ]
  const sessions: T.Session[] = []
  const pattern: Record<number, string> = { 0: 'loc_mic', 2: 'loc_mas', 3: 'loc_mcl', 6: 'loc_dah' }
  for (let n = -35; n <= 45; n++) {
    const day = d(n), wd = weekday(day)
    if (!(wd in pattern)) continue
    const isDec = day >= '2026-12-01' && day <= '2026-12-31'
    sessions.push({ id: `ses_fajr_${day}`, kind: 'fajr', division: 'strength', title: 'Fajr Move Club', locationId: pattern[wd], start: zonedToISO(day, '06:30'), end: zonedToISO(day, '07:30'), capacity: 30, coachId: 'u_ameena', status: 'scheduled', seriesId: `series_fajr_${wd}`, verified: isDec, notes: isDec ? 'On the published December schedule. Class follows Fajr; iqama varies by masjid.' : 'Demo session: this month\'s schedule is not published yet.' })
  }
  // Passes + attendance
  const passes: T.ClassPass[] = []
  const passUsage: T.PassUsage[] = []
  const attendance: T.Attendance[] = []
  const registrations: T.Registration[] = []
  const payments: T.Payment[] = []
  let payRef = 4100
  const pay = (p: Omit<T.Payment, 'id' | 'reference' | 'simulated' | 'recordedBy'> & { recordedBy?: string }): T.Payment => { const x: T.Payment = { id: uid('pay'), reference: `DEMO-PAY-${payRef++}`, simulated: true, recordedBy: p.recordedBy ?? 'system', ...p }; payments.push(x); return x }
  const fajrMembers = [sara, layla, amira, hafsaS, ...take(34)]
  fajrMembers.forEach(c => addDiv(c, 'strength'))
  const pastSessions = sessions.filter(s => s.kind === 'fajr' && new Date(s.end) < now)
  const dateInTzLocal = (iso: string) => dateInTz(iso)
  fajrMembers.forEach((c, idx) => {
    const kind = c.id === 'con_sara' ? 'pt_weekly' : c.id === 'con_layla' ? 'pt_unlimited' : R.pick(['pt_daily', 'pt_daily', 'pt_weekly', 'pt_weekly', 'pt_unlimited'])
    const pt = passTypes.find(p => p.id === kind)!
    const reg = c.id === 'con_sara' ? 0.9 : R.next() * 0.6 + 0.15
    let current: T.ClassPass | null = null
    for (const s of pastSessions) {
      if (!R.chance(reg / 2.2)) continue
      const day = dateInTzLocal(s.start)
      // find or buy a valid pass
      const valid = current && current.status === 'active' && (!current.expiresAt || s.start < current.expiresAt) && (current.creditsTotal === null || current.creditsUsed < current.creditsTotal)
      if (!valid) {
        if (current) current.status = 'expired'
        const purchasedAt = new Date(new Date(s.start).getTime() - 86400000).toISOString()
        const expiresAt = pt.validity === 'day' ? zonedToISO(addDays(day, 1), '00:00') : pt.validity === 'week' ? zonedToISO(addDays(day, 7), '00:00') : zonedToISO(addDays(endOfMonth(day), 1), '00:00')
        const payment = pay({ contactId: c.id, division: 'strength', amount: pt.price, method: 'stripe-link', status: 'succeeded', at: purchasedAt, kind: 'pass', description: pt.name })
        current = { id: uid('pass'), contactId: c.id, passTypeId: pt.id, status: 'active', purchasedAt, activatedAt: s.start, expiresAt, creditsTotal: pt.credits, creditsUsed: 0, paymentId: payment.id }
        passes.push(current)
      }
      const att: T.Attendance = { id: uid('att'), sessionId: s.id, contactId: c.id, at: new Date(new Date(s.start).getTime() + R.int(0, 12) * 60000).toISOString(), by: R.pick(['u_ameena', 'u_hana']), passId: current!.id, method: 'check-in' }
      attendance.push(att)
      registrations.push({ id: uid('reg'), sessionId: s.id, contactId: c.id, status: 'registered', at: new Date(new Date(s.start).getTime() - 86400000).toISOString(), source: 'website' })
      if (current!.creditsTotal !== null) current!.creditsUsed++
      passUsage.push({ id: uid('pu'), passId: current!.id, attendanceId: att.id, sessionId: s.id, at: att.at, credits: current!.creditsTotal === null ? 0 : 1 })
    }
    if (current && current.expiresAt && current.expiresAt < nowISO) current.status = 'expired'
    if (current && current.creditsTotal !== null && current.creditsUsed >= current.creditsTotal) current.status = 'expired'
  })
  // Story: Sara's current weekly pass has 2 of 4 credits used, valid this week
  {
    passes.filter(p => p.contactId === 'con_sara' && p.status === 'active').forEach(p => p.status = 'expired')
    const lastTwo = pastSessions.slice(-2)
    const activatedAt = new Date(new Date(lastTwo[0].start).getTime() - 30 * 60000).toISOString()
    const purchasedAt = new Date(new Date(activatedAt).getTime() - 10 * 60000).toISOString()
    const payment = pay({ contactId: 'con_sara', division: 'strength', amount: usd(60), method: 'stripe-link', status: 'succeeded', at: purchasedAt, kind: 'pass', description: 'Weekly class pass' })
    const sp: T.ClassPass = { id: 'pass_sara', contactId: 'con_sara', passTypeId: 'pt_weekly', status: 'active', purchasedAt, activatedAt, expiresAt: zonedToISO(addDays(dateInTz(activatedAt), 7), '00:00'), creditsTotal: 4, creditsUsed: 0, paymentId: payment.id }
    passes.push(sp)
    for (const s of pastSessions.filter(s => s.start >= sp.activatedAt!).slice(0, 2)) {
      // remove any earlier attendance at the same session for Sara, then count under the new pass
      for (let i = attendance.length - 1; i >= 0; i--) if (attendance[i].contactId === 'con_sara' && attendance[i].sessionId === s.id) { const aid = attendance[i].id; attendance.splice(i, 1); const pi = passUsage.findIndex(u => u.attendanceId === aid); if (pi >= 0) { const pu = passUsage[pi]; const op = passes.find(p => p.id === pu.passId); if (op && op.creditsTotal !== null) op.creditsUsed--; passUsage.splice(pi, 1) } }
      const att: T.Attendance = { id: uid('att'), sessionId: s.id, contactId: 'con_sara', at: s.start, by: 'u_hana', passId: sp.id, method: 'check-in' }
      attendance.push(att); sp.creditsUsed++
      passUsage.push({ id: uid('pu'), passId: sp.id, attendanceId: att.id, sessionId: s.id, at: att.at, credits: 1 })
    }
  }
  // Ensure Layla has an active monthly pass for this month
  if (!passes.some(p => p.contactId === 'con_layla' && p.status === 'active')) {
    const payment = pay({ contactId: 'con_layla', division: 'strength', amount: usd(100), method: 'stripe-link', status: 'succeeded', at: zonedToISO(startOfMonth(T0), '06:00'), kind: 'pass', description: 'Unlimited monthly pass' })
    passes.push({ id: uid('pass'), contactId: 'con_layla', passTypeId: 'pt_unlimited', status: 'active', purchasedAt: payment.at, activatedAt: payment.at, expiresAt: zonedToISO(addDays(endOfMonth(T0), 1), '00:00'), creditsTotal: null, creditsUsed: 0, paymentId: payment.id })
  }
  // Upcoming registrations for next sessions
  sessions.filter(s => s.kind === 'fajr' && new Date(s.start) > now).slice(0, 6).forEach((s, i) => fajrMembers.slice(0, 18 - i * 2).forEach(c => { if (R.chance(0.55)) registrations.push({ id: uid('reg'), sessionId: s.id, contactId: c.id, status: 'registered', at: at(-1), source: 'website' }) }))

  // ---------------------------------------------------------------- coaching
  const programmes: T.Programme[] = [
    { id: 'prog_1to1', name: 'Sahra & Strength 1:1 Coaching', description: 'One-on-one coaching with a personalised breakdown of lifestyle, goals and mindset, a programme built around your timeline, weekly check-ins and access to the training community.', format: '1:1, weekly check-ins', price: usd(180), status: 'active', confirmed: true },
    { id: 'prog_found', name: 'Strength Foundations (8 weeks)', description: 'A demonstration small-group programme to show how a fixed-length programme would be managed.', format: 'Small group, 8 weeks', price: usd(240), status: 'draft', confirmed: false },
  ]
  const coachingClients: T.CoachingClient[] = []
  const stages: T.CoachingStage[] = ['active', 'active', 'active', 'active', 'active', 'active', 'onboarding', 'onboarding', 'consultation', 'consultation', 'enquiry', 'paused', 'completed']
  const coachPeople = [layla, ...take(12)]
  coachPeople.forEach((c, i) => {
    addDiv(c, 'strength')
    const stage = stages[i % stages.length]
    coachingClients.push({ id: c.id === 'con_layla' ? 'cc_layla' : uid('cc'), contactId: c.id, programmeId: 'prog_1to1', coachId: i % 3 === 2 ? 'u_hana' : 'u_ameena', stage, goals: R.pick(['Build a consistent 3-day routine.', 'Feel strong and confident for hiking retreats.', 'Learn to lift with good form.', 'Return to training after a long break.']), startDate: stage === 'enquiry' || stage === 'consultation' ? undefined : d(-R.int(10, 120)), onboarding: ['Welcome call', 'Goals form reviewed', 'Programme shared', 'Community invite sent'].map((label, k) => ({ key: slugify(label), label, done: stage === 'active' || stage === 'completed' || stage === 'paused' ? true : stage === 'onboarding' ? k < 2 : false })), paymentStatus: stage === 'active' ? (i === 3 ? 'overdue' : i === 5 ? 'due' : 'current') : 'n/a', checkInDay: R.pick(['Sunday', 'Monday', 'Thursday']), notes: '' })
  })
  coachingClients.filter(c => c.stage === 'active').forEach(cc => {
    for (let w = -3; w <= 3; w++) {
      const day = d(w * 7 + R.int(0, 2))
      sessions.push({ id: uid('ses'), kind: 'training', division: 'strength', title: 'Coaching check-in', locationId: R.chance(0.7) ? 'loc_online' : 'loc_studio', start: zonedToISO(day, R.pick(['18:00', '19:00', '12:30'])), end: zonedToISO(day, R.pick(['18:45', '19:45', '13:15'])), capacity: 1, coachId: cc.coachId, status: 'scheduled', verified: false, clientId: cc.id })
    }
    for (let m = -2; m <= 0; m++) pay({ contactId: cc.contactId, division: 'strength', amount: usd(180), method: 'stripe-link', status: 'succeeded', at: zonedToISO(addMonths(T0, m), '09:00'), kind: 'coaching', description: 'Monthly coaching (demo price)' })
  })
  coachingClients.filter(c => c.stage === 'consultation').forEach(cc => sessions.push({ id: uid('ses'), kind: 'consultation', division: 'strength', title: 'Consultation call', locationId: 'loc_online', start: zonedToISO(d(R.int(1, 6)), '17:30'), end: zonedToISO(d(R.int(1, 6)), '18:00'), capacity: 1, coachId: 'u_ameena', status: 'scheduled', verified: false, clientId: cc.id }))
  sessions.forEach(s => { if (s.kind === 'consultation') s.end = new Date(new Date(s.start).getTime() + 1800000).toISOString() })

  // ---------------------------------------------------------------- football (unconfirmed division)
  const footballMembers: T.FootballMember[] = []
  const strikers = [hafsaS, ...take(33)]
  strikers.forEach((c, i) => { addDiv(c, 'strikers'); footballMembers.push({ id: c.id === 'con_hafsa' ? 'fm_hafsa' : uid('fm'), contactId: c.id, status: i < 26 ? 'active' : i < 30 ? 'pending' : 'lapsed', group: i % 3 === 0 ? 'Development group' : 'Open group', membershipType: i < 22 ? 'season' : i < 30 ? 'drop-in' : 'season', joinedAt: at(-R.int(15, 200)), renewalDue: i < 22 ? d(R.int(-5, 60)) : undefined, position: R.pick(['Not set', 'Defence', 'Midfield', 'Forward', 'Goalkeeper']), adult: true, volunteerRoles: i % 7 === 0 ? [R.pick(['Kit lead', 'Photography', 'Carpool lead', 'First aid'])] : [] }) })
  for (let n = -28; n <= 42; n++) {
    const day = d(n); if (weekday(day) !== 4) continue
    sessions.push({ id: `ses_fc_${day}`, kind: 'football', division: 'strikers', title: 'Soul Strikers training', locationId: 'loc_turf', start: zonedToISO(day, '19:30'), end: zonedToISO(day, '21:00'), capacity: 36, coachId: 'u_sumayyah', status: 'scheduled', group: 'All groups', verified: false, notes: 'Demo schedule. The club\'s real sessions and venue are not published.' })
  }
  sessions.filter(s => s.kind === 'football' && new Date(s.end) < now).forEach(s => footballMembers.filter(m => m.status === 'active').forEach(m => { if (R.chance(0.62)) attendance.push({ id: uid('att'), sessionId: s.id, contactId: m.contactId, at: s.start, by: 'u_sumayyah', method: 'check-in' }) }))
  footballMembers.filter(m => m.membershipType === 'season' && m.status !== 'pending').forEach(m => pay({ contactId: m.contactId, division: 'strikers', amount: usd(75), method: 'stripe-link', status: 'succeeded', at: new Date(new Date(m.joinedAt).getTime() + 3600000).toISOString(), kind: 'membership', description: 'Season membership (demo price)' }))
  const equipment: T.Equipment[] = [
    { id: 'eq1', item: 'Size 5 match balls', quantity: 14, condition: 'good', storedAt: 'Kit bag A', notes: '' },
    { id: 'eq2', item: 'Training bibs (two colours)', quantity: 30, condition: 'worn', storedAt: 'Kit bag B', notes: 'Six need replacing before spring.' },
    { id: 'eq3', item: 'Pop-up goals', quantity: 4, condition: 'good', storedAt: 'Coordinator car', notes: '' },
    { id: 'eq4', item: 'Cones and markers', quantity: 60, condition: 'good', storedAt: 'Kit bag A', notes: '' },
    { id: 'eq5', item: 'First-aid kit', quantity: 2, condition: 'replace', storedAt: 'Kit bag A', notes: 'Restock cold packs.' },
    { id: 'eq6', item: 'Goalkeeper gloves', quantity: 3, condition: 'worn', storedAt: 'Kit bag B', notes: '' },
  ]

  // ---------------------------------------------------------------- academy (unconfirmed offerings)
  const res = (id: string, title: string, category: string, format: T.Resource['format'], price: number, status: T.Resource['status'], desc: string, cur: T.Currency = 'USD'): T.Resource => ({ id, title, slug: slugify(title), category, format, price: { amount: toMinor(price, cur), currency: cur }, status, description: desc, preview: 'Sample pages are placeholders. No real educational material is stored in the demo.', version: status === 'draft' ? 1 : 2, versions: [{ v: 1, at: at(-90), by: 'u_zainab', note: 'First draft', body: desc }, ...(status === 'draft' ? [] : [{ v: 2, at: at(-30), by: 'u_zainab', note: 'Updated cover and contents page', body: desc }])], confirmed: false, authorId: 'u_zainab', updatedAt: at(-R.int(3, 30)) })
  const resources: T.Resource[] = [
    res('res_journal', 'Ramadan Reflection Journal', 'Journals', 'pdf', 12, 'published', 'A 30-day printable journal with a short prompt for each day.'),
    res('res_cards', 'Seerah Story Cards for Classrooms', 'Teaching resources', 'pdf', 18, 'published', 'Printable story cards for weekend-school teachers, ages 6–10.'),
    res('res_kit', 'Teaching Retreat Planning Kit', 'Teaching resources', 'bundle', 29, 'published', 'Templates for planning a one-day teaching retreat for children.'),
    res('res_tajweed', 'Tajweed Basics Workbook', 'Workbooks', 'workbook', 15, 'draft', 'A beginner workbook. Waiting on review by a qualified teacher.'),
    res('res_audio', 'Morning Adhkar Audio Pack', 'Audio', 'audio', 8, 'archived', 'Retired demonstration item.'),
  ]
  const orders: T.Order[] = []
  const entitlements: T.Entitlement[] = []
  let ordSeq = 2201
  const academyBuyers = [zahraK, layla, ...take(26)]
  academyBuyers.forEach((c, i) => {
    addDiv(c, 'academy')
    const r = resources[i % 3]
    const cad = c.region === 'ON'
    const price: T.Money = cad ? { amount: Math.round(r.price.amount * 1.37 / 100) * 100, currency: 'CAD' } : r.price
    const when = at(-R.int(1, 75), '14:00')
    const refunded = i === 9
    const p = pay({ contactId: c.id, division: 'academy', amount: price, method: 'stripe-link', status: refunded ? 'refunded' : 'succeeded', at: when, kind: 'order', description: r.title })
    const o: T.Order = { id: uid('ord'), number: `ORD-${ordSeq++}`, contactId: c.id, items: [{ resourceId: r.id, price }], total: price, status: refunded ? 'refunded' : 'paid', at: when, paymentId: p.id }
    orders.push(o)
    entitlements.push({ id: uid('ent'), contactId: c.id, resourceId: r.id, grantedAt: when, revokedAt: refunded ? at(-2) : undefined, source: 'order', orderId: o.id, downloads: refunded ? 0 : R.int(1, 4) })
  })
  entitlements.push({ id: uid('ent'), contactId: 'con_zahra', resourceId: 'res_tajweed', grantedAt: at(-5), source: 'manual', downloads: 0 })

  // ---------------------------------------------------------------- retreat & event finance
  const invoices: T.Invoice[] = []
  const refunds: T.Refund[] = []
  let invSeq = 301
  const mkInvoice = (c: T.Contact, exp: T.Experience, total: number, depositPaid: boolean, balancePaid: boolean, overdue: boolean): T.Invoice => {
    const due = exp.startDate > d(40) ? d(30) : addDays(exp.startDate, -21)
    const dep = major(exp.deposit) || 0
    const inv: T.Invoice = { id: uid('inv'), number: `SS-${invSeq++}`, contactId: c.id, division: exp.division, experienceId: exp.id, currency: 'USD', lines: [{ id: uid('ln'), description: `${exp.title} (demo price)`, quantity: 1, unit: toMinor(total), discountPct: 0, taxRate: 0 }], issueDate: d(-R.int(30, 70)), dueDate: overdue ? d(-R.int(2, 9)) : due, status: 'open', schedule: [{ id: uid('sch'), label: 'Deposit', due: d(-30), amount: toMinor(dep) }, { id: uid('sch'), label: 'Instalment 1', due: overdue ? d(-4) : addDays(due, -20), amount: toMinor((total - dep) / 2) }, { id: uid('sch'), label: 'Final balance', due: overdue ? d(-4) : due, amount: toMinor((total - dep) / 2) }], notes: 'Demonstration invoice. Not a real request for payment.', createdAt: at(-60), createdBy: 'u_rania' }
    invoices.push(inv)
    if (depositPaid) pay({ contactId: c.id, invoiceId: inv.id, division: exp.division, experienceId: exp.id, amount: usd(dep), method: 'stripe-link', status: 'succeeded', at: at(-R.int(25, 55)), kind: 'deposit', description: `Deposit: ${exp.title}` })
    if (balancePaid) pay({ contactId: c.id, invoiceId: inv.id, division: exp.division, experienceId: exp.id, amount: usd(total - dep), method: R.pick(['stripe-link', 'bank-transfer', 'zelle']), status: 'succeeded', at: at(-R.int(2, 20)), kind: 'full', description: `Balance: ${exp.title}` })
    else if (depositPaid && R.chance(0.5)) pay({ contactId: c.id, invoiceId: inv.id, division: exp.division, experienceId: exp.id, amount: usd((total - dep) / 2), method: 'stripe-link', status: 'succeeded', at: at(-R.int(3, 15)), kind: 'instalment', description: `Instalment 1: ${exp.title}` })
    return inv
  }
  function major(m?: T.Money) { return m ? m.amount / 100 : 0 }
  const umrah = experiences.find(e => e.id === 'exp_umrah')!, bd = experiences.find(e => e.id === 'exp_bangladesh')!
  umrahPar.forEach((p, i) => mkInvoice(contacts.find(c => c.id === p.contactId)!, umrah, 4200, true, p.status === 'confirmed' && i % 5 !== 1, p.status === 'pending-payment'))
  bdPar.forEach(p => mkInvoice(contacts.find(c => c.id === p.contactId)!, bd, 2450, p.status === 'confirmed', false, false))
  // past retreats revenue
  participants.filter(p => ['exp_appalachia', 'exp_bloom', 'exp_malaysia'].includes(p.experienceId)).forEach(p => { const e = experiences.find(x => x.id === p.experienceId)!; pay({ contactId: p.contactId, division: 'soul', experienceId: e.id, amount: e.price!, method: 'stripe-link', status: 'succeeded', at: zonedToISO(addDays(e.startDate, -R.int(14, 40)), '12:00'), kind: 'full', description: e.title }) })
  // Rajab & farm day event tickets
  ;['evt_rajab', 'exp_farm_oct', 'exp_farm_sep'].forEach(id => { const e = experiences.find(x => x.id === id)!; take(id === 'evt_rajab' ? 21 : 26).forEach(c => { registrations.push({ id: uid('reg'), experienceId: id, contactId: c.id, status: 'registered', at: zonedToISO(addDays(e.startDate, -R.int(3, 20)), '12:00'), source: 'website' }); attendance.push({ id: uid('att'), experienceId: id, contactId: c.id, at: zonedToISO(e.startDate, '09:00'), by: 'u_noor', method: 'check-in' }); pay({ contactId: c.id, division: 'soul', experienceId: id, amount: e.price!, method: 'stripe-link', status: 'succeeded', at: zonedToISO(addDays(e.startDate, -R.int(3, 20)), '12:00'), kind: 'full', description: e.title }) }) })
  // upcoming events registrations
  ;[['evt_sunrise', 31], ['evt_ramadan_circle', 22]].forEach(([id, n]) => { const e = experiences.find(x => x.id === id)!; take(n as number).forEach((c, i) => { registrations.push({ id: uid('reg'), experienceId: id as string, contactId: c.id, status: 'registered', at: at(-R.int(0, 12)), source: 'website' }); if (!e.isFree) pay({ contactId: c.id, division: 'soul', experienceId: id as string, amount: e.price!, method: 'stripe-link', status: 'succeeded', at: at(-R.int(0, 12)), kind: 'full', description: e.title }) }) })
  registrations.push({ id: uid('reg'), experienceId: 'evt_sunrise', contactId: 'con_layla', status: 'registered', at: at(-2), source: 'website' })
  // A refund example
  const rp = payments.find(p => p.experienceId === 'evt_ramadan_circle')!
  rp.status = 'refunded'; refunds.push({ id: uid('rf'), paymentId: rp.id, amount: rp.amount, reason: 'Could no longer attend (demo)', at: at(-1), by: 'u_rania', simulated: true })
  const academyRefund = payments.find(p => p.division === 'academy' && p.status === 'refunded')
  if (academyRefund) refunds.push({ id: uid('rf'), paymentId: academyRefund.id, amount: academyRefund.amount, reason: 'Duplicate purchase (demo)', at: at(-2), by: 'u_rania', simulated: true })
  // Bring Layla into the story with event attendance in October (farm day)
  registrations.push({ id: uid('reg'), experienceId: 'exp_farm_oct', contactId: 'con_layla', status: 'registered', at: zonedToISO('2026-10-01', '12:00'), source: 'website' })
  attendance.push({ id: uid('att'), experienceId: 'exp_farm_oct', contactId: 'con_layla', at: zonedToISO('2026-10-10', '09:00'), by: 'u_noor', method: 'check-in' })

  const expenses: T.Expense[] = []
  const exp = (p: Omit<T.Expense, 'id'>) => expenses.push({ id: uid('ex'), ...p })
  const SAR = (n: number): T.Money => ({ amount: toMinor(n, 'SAR'), currency: 'SAR' }), BDT = (n: number): T.Money => ({ amount: toMinor(n, 'BDT'), currency: 'BDT' })
  exp({ division: 'soul', experienceId: 'exp_umrah', category: 'accommodation', description: 'Makkah hotel, 5 nights (demo)', amount: SAR(78000), date: '2026-11-10', status: 'actual', vendor: 'Hotel (demo)' })
  exp({ division: 'soul', experienceId: 'exp_umrah', category: 'accommodation', description: 'Madinah hotel, 5 nights (demo)', amount: SAR(52000), date: '2026-11-12', status: 'actual', vendor: 'Hotel (demo)' })
  exp({ division: 'soul', experienceId: 'exp_umrah', category: 'transportation', description: 'Group flights (demo)', amount: usd(23800), date: '2026-11-02', status: 'actual', vendor: 'Airline (demo)' })
  exp({ division: 'soul', experienceId: 'exp_umrah', category: 'transportation', description: 'Coaches and train (demo)', amount: SAR(9500), date: '2027-01-05', status: 'forecast', vendor: 'Ground partner (demo)' })
  exp({ division: 'soul', experienceId: 'exp_umrah', category: 'food', description: 'Group meals (demo)', amount: SAR(14000), date: '2027-01-15', status: 'forecast', vendor: 'Various' })
  exp({ division: 'soul', experienceId: 'exp_umrah', category: 'facilitators', description: 'Spiritual guide honorarium (demo)', amount: usd(2500), date: '2027-01-10', status: 'forecast', vendor: 'Facilitator' })
  exp({ division: 'soul', experienceId: 'exp_umrah', category: 'processing', description: 'Card processing fees (est., demo)', amount: usd(2100), date: '2026-12-15', status: 'actual', vendor: 'Stripe (demo)' })
  exp({ division: 'soul', experienceId: 'exp_bangladesh', category: 'accommodation', description: 'Guesthouse, 13 nights (demo)', amount: BDT(520000), date: '2027-03-01', status: 'forecast', vendor: 'Guesthouse (demo)' })
  exp({ division: 'soul', experienceId: 'exp_bangladesh', category: 'transportation', description: 'Domestic flights and local transport (demo)', amount: BDT(380000), date: '2027-03-01', status: 'forecast', vendor: 'Various (demo)' })
  exp({ division: 'soul', experienceId: 'exp_bangladesh', category: 'activities', description: 'Partner programme contribution (demo)', amount: usd(2500), date: '2027-03-10', status: 'forecast', vendor: 'Local partner (demo)' })
  exp({ division: 'soul', experienceId: 'exp_bangladesh', category: 'food', description: 'Meals (demo)', amount: BDT(240000), date: '2027-03-20', status: 'forecast', vendor: 'Various' })
  exp({ division: 'soul', experienceId: 'exp_bangladesh', category: 'marketing', description: 'Instagram ads test (demo)', amount: usd(240), date: d(-12), status: 'actual', vendor: 'Meta (demo)' })
  exp({ division: 'soul', experienceId: 'exp_bangladesh', category: 'facilitators', description: 'First-aider travel (demo)', amount: usd(1600), date: '2027-02-15', status: 'forecast', vendor: 'Facilitator' })
  exp({ division: 'soul', experienceId: 'exp_appalachia', category: 'accommodation', description: 'Cabins (demo)', amount: usd(3900), date: '2026-10-01', status: 'actual', vendor: 'Cabins (demo)' })
  exp({ division: 'soul', experienceId: 'exp_appalachia', category: 'food', description: 'Catering (demo)', amount: usd(1150), date: '2026-10-20', status: 'actual', vendor: 'Caterer (demo)' })
  exp({ division: 'soul', experienceId: 'evt_rajab', category: 'venue', description: 'Hammam booking (demo)', amount: usd(1300), date: '2026-12-10', status: 'actual', vendor: 'Venue (demo)' })
  exp({ division: 'strength', category: 'equipment', description: 'Mats and bands (demo)', amount: usd(460), date: d(-40), status: 'actual', vendor: 'Supplier (demo)' })
  exp({ division: 'strength', category: 'venue', description: 'Masjid donations for class space (demo)', amount: usd(400), date: d(-20), status: 'actual', vendor: 'Masjid partners' })
  exp({ division: 'strikers', category: 'venue', description: 'Turf hire, monthly (demo)', amount: usd(880), date: d(-15), status: 'actual', vendor: 'Venue (demo)' })
  exp({ division: 'strikers', category: 'equipment', description: 'Bibs and balls (demo)', amount: usd(310), date: d(-60), status: 'actual', vendor: 'Supplier (demo)' })
  exp({ division: 'academy', category: 'other', description: 'Illustration commission (demo)', amount: usd(650), date: d(-70), status: 'actual', vendor: 'Illustrator (demo)' })
  exp({ division: 'academy', category: 'processing', description: 'Digital delivery platform (demo)', amount: usd(39), date: d(-3), status: 'actual', vendor: 'Platform (demo)' })
  const discounts: T.Discount[] = [
    { id: 'dc1', code: 'SISTERS10', description: '10% off for a friend referral (demo)', pct: 10, active: true, uses: 6 },
    { id: 'dc2', code: 'ALUMNA100', description: '$100 off for returning retreat alumnae (demo)', fixed: usd(100), active: true, uses: 3 },
    { id: 'dc3', code: 'EARLYFAJR', description: 'First daily pass free (demo)', pct: 100, active: false, uses: 14 },
  ]

  // ---------------------------------------------------------------- marketing
  const segments: T.Segment[] = [
    { id: 'seg_alumnae', name: 'Retreat alumnae', description: 'Women who have attended a Sahra & Soul retreat.', rules: [{ field: 'tag', op: 'includes', value: 'retreat alumna' }, { field: 'consent', op: 'is', value: 'marketingEmail' }], match: 'all', createdAt: at(-60) },
    { id: 'seg_newsletter', name: 'Newsletter subscribers (consented)', description: 'Everyone who opted into the member newsletter and has not unsubscribed.', rules: [{ field: 'newsletter', op: 'is', value: 'true' }, { field: 'consent', op: 'is', value: 'marketingEmail' }], match: 'all', createdAt: at(-90) },
    { id: 'seg_fajr', name: 'Fajr Move Club members', description: 'Anyone with a Strength division interest who consented to email.', rules: [{ field: 'division', op: 'includes', value: 'strength' }, { field: 'consent', op: 'is', value: 'marketingEmail' }], match: 'all', createdAt: at(-40) },
    { id: 'seg_dmv', name: 'DMV community', description: 'Local members in Virginia, Maryland and DC.', rules: [{ field: 'city', op: 'is', value: 'DMV' }, { field: 'consent', op: 'is', value: 'marketingEmail' }], match: 'all', createdAt: at(-30) },
    { id: 'seg_educators', name: 'Educators and parents', description: 'Tagged educator or parent, for Academy launches.', rules: [{ field: 'tag', op: 'includes', value: 'educator' }, { field: 'tag', op: 'includes', value: 'parent' }], match: 'any', createdAt: at(-20) },
  ]
  const campaigns: T.Campaign[] = [
    { id: 'cmp_bd', name: 'Bangladesh retreat: applications open', division: 'soul', experienceId: 'exp_bangladesh', status: 'active', goal: 'Fill 16 places with committed applicants before Jan 31.', segmentId: 'seg_alumnae', start: d(-21), end: '2027-01-31', channels: ['email', 'instagram', 'whatsapp', 'website'], utm: { source: 'instagram', medium: 'social', campaign: 'bd-retreat-2027' }, ownerId: 'u_iman', milestones: [{ id: 'm1', label: 'Announcement post', date: d(-21), done: true }, { id: 'm2', label: 'Story series: Why Cox\'s Bazar', date: d(-10), done: true }, { id: 'm3', label: 'Email to alumnae', date: d(2), done: false }, { id: 'm4', label: 'Info session (live)', date: d(9), done: false }, { id: 'm5', label: 'Last call: 7 days left', date: '2027-01-24', done: false }, { id: 'm6', label: 'Applications close', date: '2027-01-31', done: false }], createdAt: at(-25) },
    { id: 'cmp_fajr', name: 'Fajr Move Club: new month', division: 'strength', status: 'scheduled', goal: 'Remind members to renew passes for the new month.', segmentId: 'seg_fajr', start: d(1), end: d(14), channels: ['email', 'instagram'], utm: { source: 'newsletter', medium: 'email', campaign: 'fajr-new-month' }, ownerId: 'u_hana', milestones: [{ id: 'm1', label: 'Schedule graphic', date: d(1), done: false }, { id: 'm2', label: 'Renewal reminder email', date: d(2), done: false }], createdAt: at(-5) },
    { id: 'cmp_strikers', name: 'Soul Strikers spring registration', division: 'strikers', status: 'planning', goal: 'Open spring registrations (dates to be confirmed by the founder).', start: d(30), end: d(60), channels: ['instagram', 'whatsapp'], utm: { source: 'instagram', medium: 'social', campaign: 'strikers-spring' }, ownerId: 'u_sumayyah', milestones: [{ id: 'm1', label: 'Confirm venue and fees', date: d(14), done: false }], createdAt: at(-3) },
    { id: 'cmp_umrah', name: 'Umrah pre-departure series', division: 'soul', experienceId: 'exp_umrah', status: 'active', goal: 'Prepare every participant before Jan 15. Transactional series.', start: d(-14), end: '2027-01-14', channels: ['email', 'whatsapp'], utm: { source: 'email', medium: 'email', campaign: 'umrah-prep' }, ownerId: 'u_noor', milestones: [{ id: 'm1', label: 'Packing guide', date: d(-7), done: true }, { id: 'm2', label: 'Final briefing call', date: d(9), done: false }], createdAt: at(-20) },
  ]
  const B = (type: T.EmailBlock['type'], content: string, meta?: string): T.EmailBlock => ({ id: uid('blk'), type, content, meta })
  const tpl = (key: string, name: string, category: T.EmailTemplate['category'], division: T.EmailTemplate['division'], subject: string, preview: string, blocks: T.EmailBlock[]): T.EmailTemplate => ({ id: 'tpl_' + key, key, name, category, division, subject, preview, blocks })
  const emailTemplates: T.EmailTemplate[] = [
    tpl('welcome', 'Community welcome', 'marketing', 'all', 'Welcome to the collective, {{first_name}}', 'Your place in a limitless sisterhood starts here.', [B('heading', 'Welcome, {{first_name}}'), B('text', 'We are so glad you are here. Sahra & Soul is a collective of women seeking the vastness of their potential through faith, strength and adventure.'), B('text', 'Here is what to expect: the member newsletter, early access to tickets and an invitation to our WhatsApp community.'), B('button', 'See what\'s coming up', '{{site_url}}/events'), B('quote', 'Where y(our) potential is vast.')]),
    tpl('retreat_announce', 'Retreat announcement', 'marketing', 'soul', 'Applications are open: {{experience_title}}', '{{experience_dates}} · a small group, by application.', [B('heading', '{{experience_title}}'), B('details', '{{experience_dates}} · {{experience_destination}}'), B('text', '{{experience_summary}}'), B('button', 'Read more and apply', '{{experience_url}}'), B('text', 'Applications close {{application_deadline}}. Places are intentionally limited.')]),
    tpl('app_received', 'Application received', 'transactional', 'all', 'We have your application, {{first_name}}', 'Thank you for applying. Here is what happens next.', [B('heading', 'Your application is in'), B('text', 'Thank you for applying for {{experience_title}}. Every application is read by a person. We will be in touch by {{follow_up_date}}.'), B('details', 'Reference {{application_ref}}')]),
    tpl('app_accepted', 'Application accepted', 'transactional', 'all', 'You\'re in: {{experience_title}}', 'Welcome to the group. Your next steps are inside.', [B('heading', 'Welcome to the group, {{first_name}}'), B('text', 'We would love to have you on {{experience_title}}.'), B('details', 'Deposit {{deposit_amount}} · due {{deposit_due}}'), B('button', 'Pay your deposit securely', '{{payment_link}}'), B('text', 'Your preparation checklist will appear in your member portal once your deposit is received.')]),
    tpl('info_requested', 'Additional information requested', 'transactional', 'all', 'A quick question about your application', 'We need one more detail before we decide.', [B('heading', 'One more thing, {{first_name}}'), B('text', '{{request_message}}'), B('button', 'Reply to this email', 'mailto:{{reply_to}}')]),
    tpl('payment_reminder', 'Payment reminder', 'transactional', 'all', 'A gentle reminder about your balance', '{{amount_due}} is due {{due_date}}.', [B('heading', 'A gentle reminder'), B('text', 'Your balance of {{amount_due}} for {{experience_title}} is due {{due_date}}. If you need to talk about a payment plan, simply reply.'), B('button', 'View your invoice', '{{invoice_url}}')]),
    tpl('retreat_prep', 'Retreat preparation', 'transactional', 'soul', 'Preparing for {{experience_title}}', 'Your packing list, travel guidance and what to expect.', [B('heading', 'Getting ready'), B('text', 'Here is everything you need before we leave. Please read it this week.'), B('details', 'Checklist: {{checklist_summary}}'), B('button', 'Open your preparation checklist', '{{portal_url}}')]),
    tpl('event_reminder', 'Event reminder', 'transactional', 'all', 'See you {{event_day}}: {{experience_title}}', '{{event_time}} at {{event_location}}.', [B('heading', 'See you soon'), B('details', '{{event_day}} · {{event_time}} · {{event_location}}'), B('text', 'Bring water and a friend if your ticket allows it.')]),
    tpl('training_onboarding', 'Training onboarding', 'transactional', 'strength', 'Welcome to Sahra & Strength', 'Your coach, your first check-in and your community invite.', [B('heading', 'Welcome to Sahra & Strength'), B('text', 'Your coach {{coach_name}} will meet you for your first check-in on {{first_check_in}}.'), B('button', 'Join the training community', '{{community_link}}')]),
    tpl('pass_confirmation', 'Class pass confirmation', 'transactional', 'strength', 'Your {{pass_name}} is active', '{{credits_left}} · valid until {{expires_on}}.', [B('heading', 'You\'re set for Fajr Move Club'), B('details', '{{pass_name}} · {{credits_left}} · valid until {{expires_on}}'), B('text', 'Show your name at check-in. Class follows Fajr; iqama varies by masjid.')]),
    tpl('football_registration', 'Football registration', 'transactional', 'strikers', 'Welcome to Soul Strikers FC', 'Your group, your first session and what to bring.', [B('heading', 'Welcome to the club'), B('details', '{{group_name}} · first session {{first_session}}'), B('text', 'Bring water, trainers or turf shoes, and shin pads if you have them.')]),
    tpl('academy_delivery', 'Academy resource delivery', 'transactional', 'academy', 'Your download: {{resource_title}}', 'Thank you for your order. Your files are ready.', [B('heading', 'Your resource is ready'), B('text', 'Thank you for supporting Sahra Academy.'), B('button', 'Download {{resource_title}}', '{{download_link}}')]),
    tpl('feedback', 'Feedback request', 'transactional', 'all', 'How was {{experience_title}}?', 'Two minutes to help us do better.', [B('heading', 'We would love your reflections'), B('text', 'Your words shape what we do next. It takes about two minutes.'), B('button', 'Share feedback', '{{feedback_url}}')]),
  ]
  const emailCampaigns: T.EmailCampaign[] = [
    { id: 'em_bd_alumnae', campaignId: 'cmp_bd', name: 'Bangladesh: email to alumnae', templateId: 'tpl_retreat_announce', subject: 'Applications are open: Uplift Our Ummah', preview: 'March 20 – April 3, 2027 · a small group, by application.', segmentId: 'seg_alumnae', blocks: emailTemplates[1].blocks.map(b => ({ ...b, id: uid('blk') })), status: 'ready-for-review', updatedAt: at(-1), authorId: 'u_iman', category: 'marketing' },
    { id: 'em_fajr', campaignId: 'cmp_fajr', name: 'Fajr: new month reminder', templateId: 'tpl_welcome', subject: 'New month, new mornings', preview: 'Renew your pass and see this month\'s masjid schedule.', segmentId: 'seg_fajr', blocks: [B('heading', 'New month, new mornings'), B('text', 'The new Fajr Move Club schedule is ready. Renew your pass and we will see you after Fajr.'), B('button', 'See the schedule', '{{site_url}}/fajrmoveclub')], status: 'draft', updatedAt: at(-2), authorId: 'u_hana', category: 'marketing' },
  ]
  const accounts = ['@sahraandsoul', '@sahraandstrength', '@soulstrikersfc', '@sahracademy']
  const socialPosts: T.SocialPost[] = []
  const caps: [T.DivisionId, string, T.SocialPost['format'], string, string?][] = [
    ['soul', 'Applications are open for Uplift Our Ummah. Cox\'s Bazar, Mar 20 – Apr 3. A small group, by application. Link in bio.', 'carousel', 'Announcement', 'cmp_bd'],
    ['soul', 'Why Cox\'s Bazar? Part 1 of 3.', 'story', 'Education', 'cmp_bd'],
    ['soul', 'What a service day looks like (draft).', 'reel', 'Education', 'cmp_bd'],
    ['soul', 'Ask us anything about the Bangladesh retreat. Live info session next week.', 'story', 'Engagement', 'cmp_bd'],
    ['soul', '7 days left to apply.', 'story', 'Deadline', 'cmp_bd'],
    ['soul', 'Packing for Umrah: what we always forget.', 'carousel', 'Education', 'cmp_umrah'],
    ['strength', 'This month\'s Fajr Move Club schedule, masjid by masjid.', 'feed', 'Schedule', 'cmp_fajr'],
    ['strength', 'Form check Friday: hip hinge basics (needs coach review before posting).', 'reel', 'Education'],
    ['strength', 'Member spotlight (permission needed).', 'feed', 'Community'],
    ['strikers', 'Thursday nights under the lights. Spring registration details soon.', 'feed', 'Announcement', 'cmp_strikers'],
    ['strikers', 'Volunteer call: kit lead and carpool lead.', 'story', 'Community'],
    ['academy', 'A peek inside the Ramadan Reflection Journal.', 'carousel', 'Product'],
    ['academy', 'Teaching Retreat interest list (unconfirmed offering).', 'story', 'Announcement'],
    ['soul', 'Winter Sunrise Walk. Free. Sisters only.', 'feed', 'Event'],
  ]
  const postStatus: T.SocialPost['status'][] = ['published', 'published', 'approved', 'in-review', 'draft', 'scheduled', 'scheduled', 'idea', 'idea', 'draft', 'in-review', 'published', 'idea', 'approved']
  caps.forEach(([dv, cap, format, cat, cmp], i) => socialPosts.push({ id: uid('post'), account: accounts[['soul', 'strength', 'strikers', 'academy'].indexOf(dv)], division: dv, campaignId: cmp, format, caption: cap, status: postStatus[i], scheduledFor: zonedToISO(d(-14 + i * 2), '19:00'), assigneeId: dv === 'strikers' ? 'u_sumayyah' : dv === 'academy' ? 'u_zainab' : 'u_iman', category: cat, manualMetrics: postStatus[i] === 'published' ? undefined : undefined }))
  const communications: T.Communication[] = []
  const comm = (p: Omit<T.Communication, 'id'>) => communications.push({ id: uid('com'), ...p })
  comm({ contactId: 'con_layla', channel: 'email', direction: 'outbound', subject: 'Welcome to the collective, Layla', body: 'Community welcome (template).', status: 'logged', templateKey: 'welcome', category: 'marketing', at: zonedToISO('2026-09-08', '20:20') })
  comm({ contactId: 'con_layla', channel: 'email', direction: 'outbound', subject: 'You\'re in: Autumn in the Appalachians', body: 'Application accepted (template).', status: 'logged', templateKey: 'app_accepted', category: 'transactional', at: zonedToISO('2026-09-14', '10:00') })
  comm({ contactId: 'con_layla', channel: 'whatsapp', direction: 'inbound', subject: 'WhatsApp (logged manually)', body: 'Asked whether the Academy will run anything for Sunday school helpers.', status: 'logged', category: 'conversation', at: at(-6, '19:12'), by: 'u_zainab' })
  comm({ contactId: 'con_amira', channel: 'email', direction: 'outbound', subject: 'We have your application, Amira', body: 'Application received (template).', status: 'logged', templateKey: 'app_received', category: 'transactional', at: at(-3, '21:43') })
  comm({ contactId: 'con_sara', channel: 'email', direction: 'outbound', subject: 'Your Weekly class pass is active', body: 'Class pass confirmation (template).', status: 'logged', templateKey: 'pass_confirmation', category: 'transactional', at: at(-2, '05:51') })

  // ---------------------------------------------------------------- documents
  const doc = (name: string, folder: string, kind: T.DocumentFile['kind'], permission: T.DocumentFile['permission'], description: string, extra: Partial<T.DocumentFile> = {}): T.DocumentFile => ({ id: uid('doc'), name, folder, kind, permission, description, tags: [], versions: [{ v: 1, at: at(-40), by: 'u_noor', note: 'Uploaded', size: R.int(80, 4200) * 1024 }, ...(R.chance(0.4) ? [{ v: 2, at: at(-8), by: 'u_iman', note: 'Updated dates and cover', size: R.int(80, 4200) * 1024 }] : [])], tone: R.pick(['soul', 'strength', 'strikers', 'academy', 'stone']), updatedAt: at(-R.int(1, 40)), ownerId: 'u_noor', ...extra })
  const documents: T.DocumentFile[] = [
    doc('Bangladesh retreat brochure (draft).pdf', 'Retreat brochures', 'pdf', 'team', 'Demo brochure layout. Real brochure link to be supplied.', { division: 'soul', experienceId: 'exp_bangladesh', tags: ['brochure', 'draft'] }),
    doc('Umrah 2027 packing guide.pdf', 'Participant-facing instructions', 'pdf', 'participant-facing', 'Approved packing guide (demo content).', { division: 'soul', experienceId: 'exp_umrah', tags: ['packing'] }),
    doc('Partner briefing pack v2.docx', 'Retreat brochures', 'doc', 'restricted', 'Internal partner briefing. Restricted to retreat coordinators.', { division: 'soul', experienceId: 'exp_bangladesh', tags: ['internal'] }),
    doc('Sahra & Soul wordmark.svg', 'Brand assets', 'image', 'team', 'Marcellus wordmark, light and dark.', { tags: ['logo'] }),
    doc('Brand palette.pdf', 'Brand assets', 'pdf', 'team', 'Night, paper, sand, olive, rust and gold.', { tags: ['brand'] }),
    doc('Fajr Move Club schedule template.fig', 'Marketing assets', 'template', 'team', 'Monthly schedule graphic template.', { division: 'strength', tags: ['schedule'] }),
    doc('Retreat budget template.xlsx', 'Operational templates', 'sheet', 'restricted', 'Budget categories used in Command.', { tags: ['finance'] }),
    doc('Event run-of-show template.docx', 'Operational templates', 'doc', 'team', 'Timings, roles and contingencies.', { tags: ['events'] }),
    doc('Ramadan Reflection Journal (cover).png', 'Educational resources', 'image', 'team', 'Demo cover artwork.', { division: 'academy', tags: ['academy'] }),
    doc('Soul Strikers volunteer guide.pdf', 'Event materials', 'pdf', 'team', 'Roles, expectations and contacts (demo).', { division: 'strikers', tags: ['volunteers'] }),
    doc('Winter Sunrise Walk poster.png', 'Event materials', 'image', 'public', 'Poster for the community walk.', { division: 'soul', experienceId: 'evt_sunrise', tags: ['poster'] }),
  ]

  // ---------------------------------------------------------------- operations
  const projectTemplates: T.ProjectTemplate[] = [
    { key: 'intl-retreat', name: 'International retreat preparation', division: 'soul', description: 'From announcement to post-retreat feedback.', tasks: [{ title: 'Confirm dates, capacity and pricing with founder', offsetDays: -150, priority: 'high', role: 'founder' }, { title: 'Book accommodation and ground partners', offsetDays: -120, priority: 'high', role: 'retreat-coordinator' }, { title: 'Publish experience page', offsetDays: -110, priority: 'medium', role: 'marketing' }, { title: 'Review applications weekly', offsetDays: -100, priority: 'medium', role: 'retreat-coordinator' }, { title: 'Send visa guidance', offsetDays: -60, priority: 'high', role: 'retreat-coordinator' }, { title: 'Collect final balances', offsetDays: -30, priority: 'high', role: 'finance' }, { title: 'Final briefing call', offsetDays: -7, priority: 'medium', role: 'retreat-coordinator' }, { title: 'Send feedback request', offsetDays: 7, priority: 'low', role: 'marketing' }] },
    { key: 'local-event', name: 'Local event launch', division: 'soul', description: 'A community event from idea to check-in.', tasks: [{ title: 'Confirm venue and date', offsetDays: -30, priority: 'high', role: 'retreat-coordinator' }, { title: 'Publish event and open registration', offsetDays: -21, priority: 'medium', role: 'marketing' }, { title: 'Reminder email preview', offsetDays: -2, priority: 'low', role: 'marketing' }, { title: 'Check-in list ready', offsetDays: -1, priority: 'medium', role: 'retreat-coordinator' }] },
    { key: 'fitness-launch', name: 'Fitness programme launch', division: 'strength', description: 'Launch a new coaching programme.', tasks: [{ title: 'Programme outline reviewed by coach', offsetDays: -30, priority: 'high', role: 'training-coordinator' }, { title: 'Pricing confirmed by founder', offsetDays: -25, priority: 'high', role: 'founder' }, { title: 'Application form live', offsetDays: -20, priority: 'medium', role: 'marketing' }] },
    { key: 'football-cycle', name: 'Football registration cycle', division: 'strikers', description: 'A season registration from venue to first session.', tasks: [{ title: 'Confirm venue and fees', offsetDays: -30, priority: 'high', role: 'football-coordinator' }, { title: 'Open registration', offsetDays: -21, priority: 'medium', role: 'football-coordinator' }, { title: 'Assign training groups', offsetDays: -3, priority: 'medium', role: 'football-coordinator' }] },
    { key: 'academy-launch', name: 'Academy resource launch', division: 'academy', description: 'Publish a new digital resource.', tasks: [{ title: 'Content reviewed and permissions confirmed', offsetDays: -21, priority: 'high', role: 'academy-manager' }, { title: 'Preview pages ready', offsetDays: -14, priority: 'medium', role: 'academy-manager' }, { title: 'Delivery email tested', offsetDays: -3, priority: 'medium', role: 'academy-manager' }] },
    { key: 'marketing-campaign', name: 'Marketing campaign', division: 'soul', description: 'Plan, produce and report on a campaign.', tasks: [{ title: 'Campaign brief approved', offsetDays: -21, priority: 'medium', role: 'marketing' }, { title: 'Assets ready for review', offsetDays: -10, priority: 'medium', role: 'marketing' }, { title: 'Report results', offsetDays: 14, priority: 'low', role: 'marketing' }] },
  ]
  const projects: T.Project[] = [
    { id: 'prj_umrah', name: 'Umrah 2027 preparation', division: 'soul', templateKey: 'intl-retreat', experienceId: 'exp_umrah', status: 'active', createdAt: at(-150), ownerId: 'u_noor' },
    { id: 'prj_bd', name: 'Bangladesh retreat preparation', division: 'soul', templateKey: 'intl-retreat', experienceId: 'exp_bangladesh', status: 'active', createdAt: at(-60), ownerId: 'u_noor' },
    { id: 'prj_fajr', name: 'Fajr Move Club: new month', division: 'strength', status: 'active', createdAt: at(-10), ownerId: 'u_hana' },
    { id: 'prj_strikers', name: 'Soul Strikers spring registration', division: 'strikers', templateKey: 'football-cycle', status: 'active', createdAt: at(-3), ownerId: 'u_sumayyah' },
    { id: 'prj_journal', name: 'Ramadan Journal relaunch', division: 'academy', templateKey: 'academy-launch', status: 'active', createdAt: at(-14), ownerId: 'u_zainab' },
  ]
  const tasks: T.Task[] = []
  const task = (title: string, p: Partial<T.Task>) => { const t: T.Task = { id: p.id ?? uid('tsk'), title, description: p.description ?? '', status: p.status ?? 'todo', priority: p.priority ?? 'medium', assigneeId: p.assigneeId, dueDate: p.dueDate, division: p.division, projectId: p.projectId, related: p.related, subtasks: p.subtasks ?? [], dependsOn: p.dependsOn ?? [], comments: p.comments ?? [], createdAt: p.createdAt ?? at(-R.int(3, 30)), createdBy: p.createdBy ?? 'u_ameena', completedAt: p.status === 'done' ? at(-R.int(0, 6)) : undefined, source: p.source ?? 'manual' }; tasks.push(t); return t }
  const E = (id: string): T.Ref => ({ type: 'experience', id })
  task('Confirm Madinah hotel room list', { projectId: 'prj_umrah', division: 'soul', assigneeId: 'u_noor', dueDate: d(2), priority: 'high', related: E('exp_umrah'), subtasks: [{ id: 's1', title: 'Send names to hotel (secure channel)', done: true }, { id: 's2', title: 'Confirm accessible room', done: false }] })
  task('Chase final balances (4 participants)', { id: 'tsk_balances', projectId: 'prj_umrah', division: 'soul', assigneeId: 'u_rania', dueDate: d(1), priority: 'urgent', related: E('exp_umrah') })
  task('Final briefing call agenda', { projectId: 'prj_umrah', division: 'soul', assigneeId: 'u_ameena', dueDate: d(8), related: E('exp_umrah') })
  task('Book coach Jeddah → Makkah', { projectId: 'prj_umrah', division: 'soul', assigneeId: 'u_noor', status: 'done', related: E('exp_umrah') })
  task('Packing guide sent to participants', { projectId: 'prj_umrah', division: 'soul', assigneeId: 'u_noor', status: 'done', related: E('exp_umrah') })
  task('Train tickets Makkah → Madinah (opens 30 days before)', { id: 'tsk_train', projectId: 'prj_umrah', division: 'soul', assigneeId: 'u_noor', dueDate: d(-2), priority: 'high', related: E('exp_umrah'), status: 'blocked', description: 'Waiting for ticket release (demo).' })
  const t1 = task('Review new Bangladesh applications', { projectId: 'prj_bd', division: 'soul', assigneeId: 'u_noor', dueDate: d(0), priority: 'high', related: E('exp_bangladesh'), status: 'in-progress' })
  task('Visa guidance pack for accepted participants', { projectId: 'prj_bd', division: 'soul', assigneeId: 'u_noor', dueDate: d(6), related: E('exp_bangladesh'), dependsOn: [t1.id] })
  task('Confirm partner programme schedule', { projectId: 'prj_bd', division: 'soul', assigneeId: 'u_ameena', dueDate: d(10), priority: 'high', related: E('exp_bangladesh') })
  task('Publish Bangladesh itinerary preview', { projectId: 'prj_bd', division: 'soul', assigneeId: 'u_iman', dueDate: d(12), related: E('exp_bangladesh') })
  task('Info session slides', { projectId: 'prj_bd', division: 'soul', assigneeId: 'u_iman', dueDate: d(8), related: E('exp_bangladesh') })
  task('Post new month masjid schedule', { projectId: 'prj_fajr', division: 'strength', assigneeId: 'u_hana', dueDate: d(1), priority: 'high' })
  task('Confirm next month class times with each masjid', { projectId: 'prj_fajr', division: 'strength', assigneeId: 'u_hana', dueDate: d(0), priority: 'high', subtasks: [{ id: 's1', title: 'Madina Islamic Center', done: true }, { id: 's2', title: 'Muslim American Society', done: true }, { id: 's3', title: 'McLean Islamic Center', done: false }, { id: 's4', title: 'Dar Al-Hijrah', done: false }] })
  task('Follow up overdue coaching payment', { division: 'strength', assigneeId: 'u_rania', dueDate: d(-1), priority: 'medium' })
  task('Confirm spring venue and fees', { projectId: 'prj_strikers', division: 'strikers', assigneeId: 'u_sumayyah', dueDate: d(14), priority: 'high' })
  task('Replace six training bibs', { projectId: 'prj_strikers', division: 'strikers', assigneeId: 'u_sumayyah', dueDate: d(20), priority: 'low' })
  task('Tajweed workbook: qualified review', { projectId: 'prj_journal', division: 'academy', assigneeId: 'u_zainab', dueDate: d(18), priority: 'medium', status: 'in-progress' })
  task('Journal preview pages', { projectId: 'prj_journal', division: 'academy', assigneeId: 'u_zainab', dueDate: d(5), status: 'done' })
  task('Decide on Academy offerings for 2027', { division: 'academy', assigneeId: 'u_ameena', dueDate: d(21), priority: 'medium', description: 'Academy experiences and resources are unconfirmed. Choose what to launch.' })
  task('Approve Bangladesh alumnae email', { division: 'soul', assigneeId: 'u_ameena', dueDate: d(1), priority: 'high', related: { type: 'email', id: 'em_bd_alumnae' } })
  task('Winter Sunrise Walk: check-in volunteers', { division: 'soul', assigneeId: 'u_noor', dueDate: d(15), related: E('evt_sunrise') })
  task('Reconcile December Stripe payouts', { division: 'soul', assigneeId: 'u_rania', dueDate: d(3), priority: 'medium' })
  task('Year-end thank you note to masjid partners', { division: 'strength', assigneeId: 'u_ameena', dueDate: d(2), priority: 'low' })

  // ---------------------------------------------------------------- automations
  const A = (type: T.AutomationActionType, config: Record<string, string> = {}): T.AutomationAction => ({ id: uid('aa'), type, config })
  const automations: T.Automation[] = [
    { id: 'auto_app_received', name: 'Retreat application received', description: 'Files a new application, assigns a reviewer and prepares the confirmation email for review.', trigger: 'application.submitted', conditions: [{ field: 'kind', op: 'equals', value: 'retreat' }], actions: [A('upsert-contact'), A('add-to-pipeline'), A('assign-reviewer', { reviewer: 'u_noor' }), A('prepare-email', { template: 'app_received' }), A('create-task', { title: 'Review application {{ref}}', dueInDays: '3', assignee: 'u_noor' })], enabled: true, createdAt: at(-60), updatedAt: at(-10), templateKey: 'app-received' },
    { id: 'auto_accepted', name: 'Participant accepted', description: 'Runs after an authorised person accepts an application. Never accepts anyone itself.', trigger: 'application.accepted', conditions: [{ field: 'kind', op: 'equals', value: 'retreat' }], actions: [A('create-participant'), A('update-capacity'), A('prepare-payment-instructions'), A('prepare-email', { template: 'app_accepted' }), A('create-checklist')], enabled: true, createdAt: at(-60), updatedAt: at(-10), templateKey: 'accepted' },
    { id: 'auto_upcoming', name: 'Upcoming event', description: 'Seven days before an event: reminder preview, coordinator notification and open tasks.', trigger: 'experience.approaching', conditions: [{ field: 'daysUntil', op: 'lte', value: '7' }], actions: [A('prepare-email', { template: 'event_reminder' }), A('notify', { who: 'lead' })], enabled: true, createdAt: at(-50), updatedAt: at(-50), templateKey: 'upcoming' },
    { id: 'auto_overdue', name: 'Payment overdue', description: 'When an approved payment date passes with a balance, flag the account and prepare a gentle reminder.', trigger: 'payment.overdue', conditions: [{ field: 'daysOverdue', op: 'gte', value: '1' }], actions: [A('flag-account'), A('create-task', { title: 'Follow up balance for {{name}}', dueInDays: '2', assignee: 'u_rania' }), A('prepare-email', { template: 'payment_reminder' })], enabled: true, createdAt: at(-45), updatedAt: at(-12), templateKey: 'overdue' },
    { id: 'auto_pass', name: 'Class pass expiring', description: 'Three days before a pass expires: notification preview and renewal opportunity.', trigger: 'pass.expiring', conditions: [{ field: 'daysLeft', op: 'lte', value: '3' }], actions: [A('notify', { who: 'training' }), A('update-opportunity', { label: 'Renewal' })], enabled: false, createdAt: at(-30), updatedAt: at(-30), templateKey: 'pass-expiring' },
    { id: 'auto_partial', name: 'Unfinished application follow-up', description: 'When someone starts an application and stops, create a gentle follow-up task (no automatic email).', trigger: 'partial.abandoned', conditions: [{ field: 'step', op: 'gte', value: '2' }], actions: [A('create-task', { title: 'Check in with {{name}} about their unfinished form', dueInDays: '2', assignee: 'u_noor' })], enabled: true, createdAt: at(-20), updatedAt: at(-20), templateKey: 'partial' },
  ]
  const automationRuns: T.AutomationRun[] = [
    { id: uid('run'), automationId: 'auto_app_received', event: 'application.submitted', subject: { type: 'application', id: 'app_amira' }, status: 'success', steps: [{ action: 'upsert-contact', status: 'done', detail: 'Matched existing contact Amira Hassan by email.' }, { action: 'add-to-pipeline', status: 'done', detail: 'Added to Bangladesh pipeline as New.' }, { action: 'assign-reviewer', status: 'done', detail: 'Assigned to Noor Siddiqui.' }, { action: 'prepare-email', status: 'preview', detail: 'Confirmation email prepared as a preview. Not sent.' }, { action: 'create-task', status: 'done', detail: 'Task created: Review application.' }], at: at(-3, '21:43'), idempotencyKey: 'application.submitted:app_amira', test: false },
    { id: uid('run'), automationId: 'auto_overdue', event: 'payment.overdue', status: 'error', steps: [{ action: 'flag-account', status: 'done', detail: 'Account flagged.' }, { action: 'prepare-email', status: 'error', detail: 'Template variable {{invoice_url}} has no value until the payment provider is connected.' }], at: at(-1, '08:00'), idempotencyKey: 'payment.overdue:demo-1', test: false, error: 'Missing {{invoice_url}}: Stripe is in demo mode.' },
  ]

  // ---------------------------------------------------------------- website content
  const C = (type: T.ContentType, title: string, slug: string, status: T.ContentEntry['status'], excerpt: string, body: string, extra: Partial<T.ContentEntry> = {}): T.ContentEntry => ({ id: extra.id ?? uid('cnt'), type, title, slug, status, excerpt, body, seo: { title: `${title} · Sahra & Soul`, description: excerpt.slice(0, 155) }, authorId: extra.authorId ?? 'u_iman', updatedAt: extra.updatedAt ?? at(-R.int(1, 30)), revisions: [{ id: uid('rev'), at: at(-40), by: 'u_iman', title, body, excerpt, status: status === 'draft' ? 'draft' : 'published', note: 'Imported from the current site (demo copy)' }], order: extra.order ?? 0, ...extra })
  const content: T.ContentEntry[] = [
    C('homepage', 'Homepage hero', 'home-hero', 'published', 'Where y(our) potential is vast.', 'A collective of women seeking the vastness of their potential through faith, strength and adventure.', { id: 'cnt_hero', order: 1, fields: { eyebrow: 'Sahra & Soul', cta: 'Join our next retreat' } }),
    ...experiences.filter(e => ['published', 'draft'].includes(e.status)).map((e, i) => C(e.type === 'event' ? 'event' : 'experience', e.title, e.slug, e.status === 'published' ? 'published' : 'draft', e.summary, e.description, { id: `cnt_${e.id}`, linkedExperienceId: e.id, division: e.division, order: 10 + i })),
    C('class-schedule', 'Fajr Move Club schedule', 'fajrmoveclub', 'published', 'Class after Fajr at four masjids across Northern Virginia.', 'Sundays: Madina Islamic Center. Tuesdays: Muslim American Society. Wednesdays: McLean Islamic Center. Saturdays: Dar Al-Hijrah. Class runs about 6:30–7:30 am; Fajr iqama varies at each masjid.', { id: 'cnt_fajr', division: 'strength', order: 30 }),
    C('division', 'Sahra & Strength', 'sahra-and-strength', 'published', 'Personal training with Ameena, a NASM Certified Personal Trainer.', 'One-on-one coaching, a programme built around your timeline, weekly check-ins and a live community of women training together.', { division: 'strength', order: 31 }),
    C('division', 'Soul Strikers FC', 'soul-strikers-fc', 'draft', 'A football club for sisters. (Unconfirmed copy.)', 'Placeholder copy. The club\'s public details are not on the website yet.', { division: 'strikers', order: 32 }),
    C('division', 'Sahra Academy', 'sahra-academy', 'draft', 'Educational experiences and resources. (Unconfirmed copy.)', 'Placeholder copy until the founder confirms Academy offerings.', { division: 'academy', order: 33 }),
    C('journal', 'What a volunteer retreat is (and isn\'t)', 'what-a-volunteer-retreat-is', 'draft', 'Service, sisterhood and humility: a draft journal article.', 'Draft article for the demonstration.', { order: 40 }),
    C('faq', 'Who can join a retreat?', 'faq-who-can-join', 'published', 'Our retreats are for women.', 'Our retreats and events are for women. Some experiences are by application so the group can be held well.', { order: 50 }),
    C('faq', 'What does the visa for Bangladesh cost?', 'faq-bangladesh-visa', 'published', 'About $160 per person, varying by passport.', 'The public retreat page estimates the Bangladesh visa fee at about $160 per person, which may vary by passport country. Participants pay it themselves.', { order: 51 }),
    C('testimonial', 'Placeholder testimonial', 'testimonial-placeholder', 'draft', 'Replace with a real, approved review.', 'Placeholder. Real reviews must be used with the reviewer\'s permission.', { order: 60 }),
  ]

  // ---------------------------------------------------------------- inbox
  const threads: T.InboxThread[] = []
  const th = (p: Partial<T.InboxThread> & { name: string; subject: string; category: T.InboxThread['category']; first: string }) => {
    const t: T.InboxThread = { id: p.id ?? uid('thr'), contactId: p.contactId, name: p.name, email: p.email ?? p.name.toLowerCase().replace(/[^a-z]+/g, '.') + '@example.com', category: p.category, division: p.division, subject: p.subject, status: p.status ?? 'open', priority: p.priority ?? 'normal', assigneeId: p.assigneeId, channel: p.channel ?? 'website-form', messages: [{ id: uid('msg'), from: 'contact', body: p.first, at: p.updatedAt ?? at(-R.int(0, 6), '15:20') }, ...(p.messages ?? [])], notes: p.notes ?? [], taskIds: [], updatedAt: p.updatedAt ?? at(-R.int(0, 6), '15:20'), unread: p.unread ?? true }
    threads.push(t); return t
  }
  th({ id: 'thr_layla', contactId: 'con_layla', name: 'Layla Rahman', email: layla.email, category: 'academy', division: 'academy', subject: 'Teaching retreat for Sunday school helpers?', first: 'Salaam! I just applied for the teaching retreat. Will there be anything for people who help with younger kids (6–8)? Also is it okay that I am not a "real" teacher, haha.', assigneeId: 'u_zainab', updatedAt: at(-1, '21:12') })
  th({ name: 'Ruqayyah Barakat', subject: 'Bangladesh retreat: physical demands?', category: 'retreats', division: 'soul', first: 'How physically demanding are the service days? I want to be honest with myself before applying.', assigneeId: 'u_noor', priority: 'high' })
  th({ name: 'Partnership enquiry', email: 'partnerships@example.org', subject: 'Modest activewear collaboration', category: 'partnerships', first: 'We are a modest activewear brand and would love to sponsor Fajr Move Club kits. Who should we speak to?', channel: 'email', assigneeId: 'u_ameena' })
  th({ name: 'Habiba Osman', subject: 'Can I buy a pass at the door?', category: 'fitness', division: 'strength', first: 'Can I pay at the masjid on Sunday or do I need to buy online first?', assigneeId: 'u_hana', messages: [{ id: uid('msg'), from: 'team', by: 'u_hana', body: 'Salaam Habiba! Online is best so we can see you on the check-in list. Here is the link (demo).', at: at(-1, '09:00'), draft: true }] })
  th({ name: 'Nadia Hamid', subject: 'Joining Soul Strikers as a total beginner', category: 'football', division: 'strikers', first: 'I have never played football. Is the development group okay for me? I am 34.', assigneeId: 'u_sumayyah' })
  th({ name: 'Community member', email: 'kindmember@example.com', subject: 'Lost water bottle at Dar Al-Hijrah', category: 'support', first: 'I left a green bottle on Saturday. Did anyone see it?', status: 'resolved', unread: false })
  th({ name: 'Muna Raza', subject: 'Umrah waitlist', category: 'retreats', division: 'soul', first: 'If a place opens on Umrah, I can be ready with a deposit within 24 hours.', assigneeId: 'u_noor', status: 'waiting', unread: false })
  th({ name: 'Weekend school', email: 'office.weekendschool@example.org', subject: 'Bulk order of Seerah Story Cards', category: 'academy', division: 'academy', first: 'We would like 12 printed sets for our classes. Do you offer an organisation licence?', channel: 'email', assigneeId: 'u_zainab' })
  th({ name: 'Salma Jaber', subject: 'Instagram DM (logged manually)', category: 'fitness', division: 'strength', first: 'Asked whether postpartum training is available. Logged from an Instagram DM by Hana; the DM itself stays in Instagram.', channel: 'instagram-logged', assigneeId: 'u_hana', unread: false })

  // ---------------------------------------------------------------- notifications, activity, audit
  const notifications: T.Notification[] = [
    { id: uid('ntf'), kind: 'application', title: '4 new Bangladesh applications', body: 'Submitted in the last 2 days.', at: at(0, '00:30'), read: false, href: '/applications?experience=exp_bangladesh&status=new', division: 'soul' },
    { id: uid('ntf'), kind: 'review', title: 'Amira Hassan: follow-up due', body: 'Under review since ' + 'three days ago.', at: at(0, '08:00'), read: false, href: '/applications/app_amira', division: 'soul' },
    { id: uid('ntf'), kind: 'payment', title: '4 Umrah balances overdue', body: 'Final balances were due before departure.', at: at(-1, '08:00'), read: false, href: '/finance?tab=outstanding', division: 'soul' },
    { id: uid('ntf'), kind: 'content', title: 'Email ready for your approval', body: 'Bangladesh: email to alumnae.', at: at(-1, '16:20'), read: false, href: '/marketing?tab=email&id=em_bd_alumnae', division: 'soul' },
    { id: uid('ntf'), kind: 'class', title: 'Fajr Move Club tomorrow', body: 'Next class and registrations.', at: at(0, '05:00'), read: true, href: '/strength?tab=classes', division: 'strength' },
    { id: uid('ntf'), kind: 'integration', title: 'Automation could not finish', body: 'Payment overdue: missing invoice link while Stripe is in demo mode.', at: at(-1, '08:01'), read: false, href: '/automations?id=auto_overdue', division: undefined },
    { id: uid('ntf'), kind: 'task', title: 'Task overdue: train tickets', body: 'Blocked, waiting for ticket release.', at: at(-1, '09:00'), read: true, href: '/operations?task=tsk_train', division: 'soul' },
    { id: uid('ntf'), kind: 'pass', title: '6 class passes expire this week', body: 'Renewal opportunities.', at: at(-1, '07:00'), read: true, href: '/strength?tab=passes', division: 'strength' },
  ]
  const activity: T.Activity[] = []
  const act = (p: Omit<T.Activity, 'id'>) => activity.push({ id: uid('act'), ...p })
  // Layla's connected journey
  act({ at: zonedToISO('2026-09-08', '20:14'), contactId: 'con_layla', division: 'soul', type: 'subscribed', label: 'Joined the member newsletter and WhatsApp community' })
  act({ at: zonedToISO('2026-09-12', '20:00'), contactId: 'con_layla', division: 'soul', type: 'application', label: 'Applied for Autumn in the Appalachians', related: { type: 'experience', id: 'exp_appalachia' } })
  act({ at: zonedToISO('2026-09-14', '10:00'), contactId: 'con_layla', division: 'soul', type: 'accepted', label: 'Accepted for Autumn in the Appalachians', related: { type: 'experience', id: 'exp_appalachia' } })
  act({ at: zonedToISO('2026-10-10', '09:00'), contactId: 'con_layla', division: 'soul', type: 'attended', label: 'Attended A Day at the Farm (October)', related: { type: 'experience', id: 'exp_farm_oct' } })
  act({ at: zonedToISO('2026-10-25', '16:00'), contactId: 'con_layla', division: 'soul', type: 'attended', label: 'Completed Autumn in the Appalachians', related: { type: 'experience', id: 'exp_appalachia' } })
  act({ at: zonedToISO('2026-11-01', '06:00'), contactId: 'con_layla', division: 'strength', type: 'coaching', label: 'Started Sahra & Strength 1:1 coaching' })
  act({ at: at(-6, '19:12'), contactId: 'con_layla', division: 'academy', type: 'message', label: 'Asked about Academy options on WhatsApp (logged)' })
  act({ at: at(-1, '21:05'), contactId: 'con_layla', division: 'academy', type: 'application', label: 'Applied for the Teaching Retreat (Academy)', related: { type: 'application', id: 'app_layla_academy' } })
  // generic activity from applications, payments, attendance
  applications.forEach(a => act({ at: a.submittedAt, contactId: a.contactId, division: a.division, type: 'application', label: `Application ${a.ref} submitted`, related: { type: 'application', id: a.id } }))
  payments.filter(p => p.at > at(-30)).forEach(p => act({ at: p.at, contactId: p.contactId, division: p.division, type: 'payment', label: `Payment recorded: ${p.description} (simulated)`, related: { type: 'payment', id: p.id } }))
  attendance.filter(a => a.at > at(-21)).forEach(a => { const s = sessions.find(x => x.id === a.sessionId); act({ at: a.at, contactId: a.contactId, division: s?.division ?? 'soul', type: 'attended', label: s ? `Checked in: ${s.title}` : 'Checked in', related: a.sessionId ? { type: 'session', id: a.sessionId } : undefined }) })
  // lastActivity
  const last = new Map<string, string>()
  activity.forEach(a => { if (a.contactId && (!last.get(a.contactId) || a.at > last.get(a.contactId)!)) last.set(a.contactId, a.at) })
  contacts.forEach(c => { c.lastActivityAt = last.get(c.id) ?? c.createdAt })
  const audit: T.AuditLog[] = [
    { id: uid('aud'), at: at(-3, '21:43'), actorId: 'system', action: 'application.created', entity: { type: 'application', id: 'app_amira', label: 'APP application from Amira Hassan' }, detail: 'Received from the website form (demo).' },
    { id: uid('aud'), at: at(-2, '10:12'), actorId: 'u_noor', action: 'application.status', entity: { type: 'application', id: 'app_amira', label: 'Amira Hassan' }, detail: 'New → Under review' },
    { id: uid('aud'), at: at(-1, '16:20'), actorId: 'u_iman', action: 'email.submitted-for-review', entity: { type: 'email', id: 'em_bd_alumnae', label: 'Bangladesh: email to alumnae' }, detail: 'Submitted for founder approval.' },
  ]

  const integrations: T.Integration[] = [
    { id: 'int_stripe', name: 'Stripe', category: 'Payments', status: 'demo', description: 'Payment links, deposits and webhooks.', replaces: 'Stripe payment links in use today', notes: 'Demo mode: every payment in Command is simulated and labelled. Live payments need server-side webhook verification.' },
    { id: 'int_jotform', name: 'Jotform', category: 'Forms', status: 'not-connected', description: 'Import submissions from the current personal-training application.', replaces: 'Kept as-is until the founder decides', notes: 'Would sync through a server webhook, never from the browser.' },
    { id: 'int_gforms', name: 'Google Forms', category: 'Forms', status: 'not-connected', description: 'Import the New Members Form and retreat forms.', notes: 'Requires Google Workspace authorisation.' },
    { id: 'int_gcal', name: 'Google Calendar', category: 'Scheduling', status: 'requires-configuration', description: 'Two-way sync of classes, sessions and retreat dates.', notes: 'Needs a Google account choice and calendar mapping.' },
    { id: 'int_email', name: 'Email marketing provider', category: 'Email', status: 'not-connected', description: 'Send approved campaigns and transactional emails.', notes: 'Command never sends email in demo mode.' },
    { id: 'int_accounting', name: 'Accounting software', category: 'Finance', status: 'not-connected', description: 'Export payouts and expenses to an approved accounting platform.', notes: 'Command is operational reporting, not certified accounting.' },
    { id: 'int_storage', name: 'Secure file storage', category: 'Files', status: 'requires-configuration', description: 'Restricted storage for approved participant documents.', notes: 'Passports, medical and ID documents are never stored in the demo.' },
    { id: 'int_site', name: 'Sahra & Soul 2.0 public API', category: 'Website', status: 'demo', description: 'Publishes listings, schedules and availability; receives applications and registrations.', notes: 'Simulated locally. The live sahraandsoul.com site is not connected.' },
    { id: 'int_whatsapp', name: 'WhatsApp Business', category: 'Messaging', status: 'not-connected', description: 'Community announcements and replies.', notes: 'Requires an approved WhatsApp Business API account. Command does not read WhatsApp today.' },
  ]

  const settings: T.Settings = {
    orgName: 'Sahra & Soul', legalName: 'Sahra & Soul (legal name to confirm)', timezone: ORG_TZ, reportingCurrency: 'USD',
    fxToUSD: { USD: 1, CAD: 0.73, GBP: 1.27, BDT: 0.0082, SAR: 0.2667 }, fxNote: 'Demo conversion rates fixed on Dec 29, 2026. Production would use the payment provider\'s settlement rates.',
    fiscalYearStart: 1, weekStartsOn: 0,
    retention: { applicationsMonths: 24, partialSubmissionsDays: 30, auditMonths: 36, inactiveContactsMonths: 36 },
    notificationPrefs: { application: true, event: true, review: true, task: true, payment: true, class: true, pass: true, content: true, integration: true, automation: true },
    brand: { primary: '#2A3320', accent: '#9C4A2F', wordmark: 'SAHRA & SOUL' },
    divisions: { soul: { enabled: true, managerId: 'u_noor', defaultCurrency: 'USD' }, strength: { enabled: true, managerId: 'u_hana', defaultCurrency: 'USD' }, strikers: { enabled: true, managerId: 'u_sumayyah', defaultCurrency: 'USD' }, academy: { enabled: true, managerId: 'u_zainab', defaultCurrency: 'USD' } },
    currentUserId: 'u_ameena', theme: 'light', sidebarCollapsed: false, demoSeededAt: nowISO, demoVersion: DEMO_VERSION,
  }

  return {
    divisions, roles, users, contacts, notes: [
      { id: uid('note'), contactId: 'con_layla', body: 'Very encouraging presence on the Appalachians retreat. Asked to be told first about anything Academy-related.', authorId: 'u_noor', at: zonedToISO('2026-10-26', '10:00'), pinned: true },
      { id: uid('note'), contactId: 'con_amira', body: 'Spoke briefly at the farm day. Has real experience volunteering with refugee families.', authorId: 'u_noor', at: at(-2, '10:00') },
    ], internalNotes: [{ id: uid('in'), subjectType: 'application', subjectId: 'app_amira', body: 'Strong fit. Check she is comfortable with the 15-day length.', by: 'u_noor', at: at(-2, '10:14') }],
    experiences, facilitators, locations, itineraryDays, activities, applications, partials, participants, rooms, transports,
    sessions, registrations, attendance, passTypes, passes, passUsage, programmes, coachingClients, footballMembers, equipment,
    resources, orders, entitlements, invoices, payments, refunds, expenses, discounts, segments, campaigns, emailTemplates, emailCampaigns,
    communications, socialPosts, documents, tasks, projects, projectTemplates, automations, automationRuns, content, threads,
    notifications, audit, activity, integrations, savedViews: [
      { id: 'sv1', module: 'community', name: 'Retreat alumnae in the DMV', query: { tag: 'retreat alumna', region: 'DMV' }, createdBy: 'u_noor', shared: true },
      { id: 'sv2', module: 'community', name: 'No marketing consent', query: { consent: 'none' }, createdBy: 'u_iman', shared: true },
      { id: 'sv3', module: 'applications', name: 'Needs a decision', query: { status: 'under-review' }, createdBy: 'u_ameena', shared: false },
    ], recent: [], settings,
  }
}
