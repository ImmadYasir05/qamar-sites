// Sahra Command — domain model.
// Every record in the demonstration is fictional. Amounts are integer minor units (cents, paisa, halala).

export type ID = string
export type ISO = string // ISO 8601 timestamp, always stored in UTC
export type DateOnly = string // YYYY-MM-DD

export type DivisionId = 'soul' | 'strength' | 'strikers' | 'academy'
export type Currency = 'USD' | 'CAD' | 'BDT' | 'SAR' | 'GBP'
export interface Money { amount: number; currency: Currency }

export interface Division { id: DivisionId; name: string; short: string; handle: string; description: string; color: string; confirmed: boolean }

export type RoleId = 'founder' | 'division-manager' | 'retreat-coordinator' | 'training-coordinator' | 'football-coordinator' | 'academy-manager' | 'marketing' | 'finance' | 'viewer'
export type Permission =
  | 'contacts.read' | 'contacts.write' | 'contacts.export' | 'contacts.import' | 'contacts.delete'
  | 'applications.read' | 'applications.decide' | 'applications.write'
  | 'experiences.read' | 'experiences.write' | 'experiences.publish'
  | 'participants.restricted'
  | 'classes.checkin' | 'classes.write'
  | 'coaching.read' | 'coaching.write'
  | 'football.read' | 'football.write'
  | 'academy.read' | 'academy.write'
  | 'finance.read' | 'finance.write' | 'finance.export'
  | 'marketing.read' | 'marketing.write'
  | 'website.read' | 'website.publish'
  | 'tasks.write'
  | 'automations.manage'
  | 'settings.manage' | 'team.manage' | 'demo.reset'
export interface Role { id: RoleId; name: string; description: string; permissions: Permission[]; divisions: DivisionId[] | 'all' }
export interface User { id: ID; name: string; initials: string; title: string; roleId: RoleId; email: string; fictional: boolean; tone: string }

export interface Consent { marketingEmail: boolean; whatsapp: boolean; sms: boolean; updatedAt: ISO; source: string; unsubscribed: boolean }
export interface Contact {
  id: ID; firstName: string; lastName: string; email: string; phone?: string; city: string; region: string
  divisions: DivisionId[]; tags: string[]; ownerId: ID; source: LeadSource
  communityMember: boolean; newsletter: boolean; consent: Consent
  status: 'active' | 'archived'; createdAt: ISO; lastActivityAt: ISO; duplicateOf?: ID
}
export type LeadSource = 'website' | 'instagram' | 'referral' | 'event' | 'jotform' | 'google-forms' | 'whatsapp' | 'manual' | 'import'
export interface Note { id: ID; contactId: ID; body: string; authorId: ID; at: ISO; pinned?: boolean }

export type ExperienceType = 'retreat' | 'event' | 'academy'
export type ExperienceStatus = 'draft' | 'published' | 'completed' | 'archived' | 'cancelled'
export interface Verification { verified: boolean; fields: string[]; source?: string; checkedAt?: ISO; note?: string }
export interface Experience {
  id: ID; type: ExperienceType; division: DivisionId; title: string; slug: string; status: ExperienceStatus
  category: string; destination: string; locationId?: ID; timezone: string
  startDate: DateOnly; endDate: DateOnly; startTime?: string; endTime?: string
  capacity: number; applicationRequired: boolean; applicationDeadline?: DateOnly
  price?: Money; deposit?: Money; isFree: boolean; waitlistEnabled: boolean
  summary: string; description: string; publicStatusLabel?: string
  verification: Verification; facilitatorIds: ID[]; leadId: ID
  itineraryStatus: 'draft' | 'published'; createdAt: ISO; updatedAt: ISO
  recurrence?: Recurrence; seriesId?: ID; tone: string
}
export interface Recurrence { freq: 'weekly' | 'monthly'; interval: number; byWeekday?: number[]; until?: DateOnly; count?: number }

export interface Facilitator { id: ID; name: string; role: string; fictional: boolean }
export interface Location { id: ID; name: string; address: string; city: string; kind: 'masjid' | 'venue' | 'field' | 'online' | 'destination' | 'studio'; verified: boolean }

export interface ItineraryDay { id: ID; experienceId: ID; dayIndex: number; date: DateOnly; title: string }
export interface ActivityBlock { id: ID; dayId: ID; experienceId: ID; order: number; start: string; end: string; title: string; location: string; description: string; facilitatorId?: ID; internalNote: string; publicNote: string; kind: 'worship' | 'activity' | 'meal' | 'travel' | 'rest' | 'learning' | 'service' }

export type ApplicationKind = 'retreat' | 'training' | 'football' | 'academy' | 'enquiry'
export type ApplicationStatus = 'new' | 'under-review' | 'info-requested' | 'accepted' | 'waitlisted' | 'declined' | 'withdrawn'
export interface StatusChange { from: ApplicationStatus | null; to: ApplicationStatus; at: ISO; by: ID; note?: string }
export interface Application {
  id: ID; ref: string; kind: ApplicationKind; contactId: ID; experienceId?: ID; division: DivisionId
  status: ApplicationStatus; reviewerId?: ID; submittedAt: ISO; followUpDue?: DateOnly
  answers: { q: string; a: string }[]; source: 'website' | 'jotform' | 'google-forms' | 'manual' | 'demo-public-form'
  history: StatusChange[]; priority: 'normal' | 'high'
}
export interface InternalNote { id: ID; subjectType: string; subjectId: ID; body: string; by: ID; at: ISO }
export interface PartialSubmission { id: ID; formKey: PublicFormKey; name?: string; email?: string; step: number; totalSteps: number; answers: Record<string, string>; startedAt: ISO; updatedAt: ISO; status: 'in-progress' | 'abandoned' | 'converted' | 'dismissed'; convertedTo?: ID }
export type PublicFormKey = 'retreat-application' | 'training-application' | 'football-registration' | 'academy-interest' | 'fajr-pass' | 'newsletter' | 'general-enquiry'

export interface ChecklistItem { key: string; label: string; done: boolean; doneAt?: ISO }
export interface Participant {
  id: ID; experienceId: ID; contactId: ID; applicationId?: ID
  status: 'confirmed' | 'pending-payment' | 'cancelled' | 'attended'
  checklist: ChecklistItem[]; roomId?: ID; transportIds: ID[]; joinedAt: ISO; portalAccess: 'none' | 'invited' | 'active'
}
export interface Room { id: ID; experienceId: ID; property: string; name: string; capacity: number; notes: string }
export interface Transport { id: ID; experienceId: ID; label: string; provider: string; mode: 'flight' | 'coach' | 'van' | 'train' | 'boat'; departAt: ISO; arriveAt: ISO; from: string; to: string; seats: number; participantIds: ID[]; notes: string; reminderTaskId?: ID }

export type SessionKind = 'fajr' | 'training' | 'football' | 'academy' | 'consultation'
export interface Session {
  id: ID; kind: SessionKind; division: DivisionId; title: string; locationId?: ID
  start: ISO; end: ISO; capacity: number; coachId?: ID; group?: string; seriesId?: ID
  status: 'scheduled' | 'cancelled'; verified: boolean; clientId?: ID; notes?: string
}
export interface Registration { id: ID; sessionId?: ID; experienceId?: ID; contactId: ID; status: 'registered' | 'waitlisted' | 'cancelled'; at: ISO; source: string }
export interface Attendance { id: ID; sessionId?: ID; experienceId?: ID; contactId: ID; at: ISO; by: ID; passId?: ID; method: 'check-in' | 'manual' | 'import' }

export interface PassType { id: ID; name: string; price: Money; credits: number | null; validity: 'day' | 'week' | 'calendar-month'; validityDays?: number; eligibleLocationIds: ID[] | 'all'; active: boolean; description: string; note: string }
export interface ClassPass { id: ID; contactId: ID; passTypeId: ID; status: 'active' | 'expired' | 'pending-payment' | 'cancelled'; purchasedAt: ISO; activatedAt?: ISO; expiresAt?: ISO; creditsTotal: number | null; creditsUsed: number; paymentId?: ID }
export interface PassUsage { id: ID; passId: ID; attendanceId: ID; sessionId: ID; at: ISO; credits: number }

export interface Programme { id: ID; name: string; description: string; format: string; price?: Money; status: 'active' | 'draft'; confirmed: boolean }
export type CoachingStage = 'enquiry' | 'consultation' | 'onboarding' | 'active' | 'paused' | 'completed'
export interface CoachingClient { id: ID; contactId: ID; programmeId: ID; coachId: ID; stage: CoachingStage; goals: string; startDate?: DateOnly; onboarding: ChecklistItem[]; paymentStatus: 'current' | 'due' | 'overdue' | 'n/a'; checkInDay: string; notes: string }

export interface FootballMember { id: ID; contactId: ID; status: 'pending' | 'active' | 'lapsed' | 'paused'; group: string; membershipType: 'season' | 'drop-in' | 'volunteer'; joinedAt: ISO; renewalDue?: DateOnly; position?: string; adult: boolean; volunteerRoles: string[] }
export interface Equipment { id: ID; item: string; quantity: number; condition: 'good' | 'worn' | 'replace'; storedAt: string; notes: string }

export interface ResourceVersion { v: number; at: ISO; by: ID; note: string; body: string }
export interface Resource { id: ID; title: string; slug: string; category: string; format: 'pdf' | 'workbook' | 'video-course' | 'audio' | 'bundle'; price: Money; status: 'draft' | 'published' | 'archived'; description: string; preview: string; version: number; versions: ResourceVersion[]; confirmed: boolean; authorId: ID; updatedAt: ISO }
export interface Order { id: ID; number: string; contactId: ID; items: { resourceId: ID; price: Money }[]; total: Money; status: 'paid' | 'refunded' | 'pending'; at: ISO; paymentId?: ID }
export interface Entitlement { id: ID; contactId: ID; resourceId: ID; grantedAt: ISO; revokedAt?: ISO; source: 'order' | 'manual' | 'retreat'; orderId?: ID; downloads: number }

export interface InvoiceLine { id: ID; description: string; quantity: number; unit: number; discountPct: number; taxRate: number }
export interface InstalmentPlanItem { id: ID; label: string; due: DateOnly; amount: number }
export type InvoiceStatus = 'draft' | 'open' | 'partially-paid' | 'paid' | 'void' | 'overdue'
export interface Invoice { id: ID; number: string; contactId: ID; division: DivisionId; experienceId?: ID; currency: Currency; lines: InvoiceLine[]; issueDate: DateOnly; dueDate: DateOnly; status: InvoiceStatus; schedule: InstalmentPlanItem[]; notes: string; createdAt: ISO; createdBy: ID }
export type PaymentMethod = 'stripe-link' | 'card' | 'bank-transfer' | 'cash' | 'zelle'
export interface Payment { id: ID; reference: string; contactId: ID; invoiceId?: ID; division: DivisionId; experienceId?: ID; amount: Money; method: PaymentMethod; status: 'succeeded' | 'pending' | 'refunded' | 'partially-refunded' | 'failed'; at: ISO; kind: 'deposit' | 'instalment' | 'full' | 'pass' | 'order' | 'membership' | 'coaching'; simulated: true; recordedBy: ID; description: string }
export interface Refund { id: ID; paymentId: ID; amount: Money; reason: string; at: ISO; by: ID; simulated: true }
export type ExpenseCategory = 'accommodation' | 'transportation' | 'activities' | 'food' | 'facilitators' | 'marketing' | 'processing' | 'venue' | 'equipment' | 'other'
export interface Expense { id: ID; division: DivisionId; experienceId?: ID; category: ExpenseCategory; description: string; amount: Money; date: DateOnly; status: 'forecast' | 'actual'; vendor: string }
export interface Discount { id: ID; code: string; description: string; pct?: number; fixed?: Money; active: boolean; uses: number }

export interface SegmentRule { field: 'division' | 'tag' | 'communityMember' | 'newsletter' | 'consent' | 'city' | 'attendedExperience' | 'hasActivePass' | 'source'; op: 'is' | 'is-not' | 'includes'; value: string }
export interface Segment { id: ID; name: string; description: string; rules: SegmentRule[]; match: 'all' | 'any'; createdAt: ISO }
export type CampaignStatus = 'planning' | 'draft' | 'scheduled' | 'active' | 'completed'
export interface Campaign { id: ID; name: string; division: DivisionId; experienceId?: ID; status: CampaignStatus; goal: string; segmentId?: ID; start: DateOnly; end: DateOnly; channels: ('email' | 'instagram' | 'whatsapp' | 'website')[]; utm: { source: string; medium: string; campaign: string }; ownerId: ID; milestones: { id: ID; label: string; date: DateOnly; done: boolean }[]; createdAt: ISO }
export interface EmailBlock { id: ID; type: 'heading' | 'text' | 'button' | 'divider' | 'details' | 'quote' | 'image'; content: string; meta?: string }
export interface EmailTemplate { id: ID; key: string; name: string; category: 'transactional' | 'marketing'; division: DivisionId | 'all'; subject: string; preview: string; blocks: EmailBlock[] }
export interface EmailCampaign { id: ID; campaignId?: ID; name: string; templateId: ID; subject: string; preview: string; segmentId?: ID; blocks: EmailBlock[]; status: 'draft' | 'ready-for-review' | 'approved' | 'scheduled-demo'; scheduledFor?: ISO; updatedAt: ISO; authorId: ID; category: 'marketing' | 'transactional' }
export interface Communication { id: ID; contactId: ID; channel: 'email' | 'whatsapp' | 'sms' | 'call' | 'instagram'; direction: 'outbound' | 'inbound'; subject: string; body: string; status: 'preview-not-sent' | 'logged' | 'received' | 'draft'; templateKey?: string; category: 'transactional' | 'marketing' | 'conversation'; at: ISO; by?: ID; related?: Ref }
export interface SocialPost { id: ID; account: string; division: DivisionId; campaignId?: ID; format: 'feed' | 'story' | 'reel' | 'carousel'; caption: string; assetId?: ID; status: 'idea' | 'draft' | 'in-review' | 'approved' | 'scheduled' | 'published'; scheduledFor?: ISO; assigneeId: ID; category: string; manualMetrics?: { reach?: number; saves?: number; enteredBy: ID; at: ISO } }

export interface DocumentVersion { v: number; at: ISO; by: ID; note: string; size: number }
export interface DocumentFile { id: ID; name: string; folder: string; kind: 'image' | 'pdf' | 'doc' | 'sheet' | 'template' | 'video'; division?: DivisionId; experienceId?: ID; tags: string[]; versions: DocumentVersion[]; permission: 'team' | 'restricted' | 'participant-facing' | 'public'; description: string; tone: string; updatedAt: ISO; ownerId: ID }

export type TaskStatus = 'todo' | 'in-progress' | 'blocked' | 'done'
export type Priority = 'low' | 'medium' | 'high' | 'urgent'
export interface Ref { type: EntityType; id: ID }
export interface Task { id: ID; title: string; description: string; status: TaskStatus; priority: Priority; assigneeId?: ID; dueDate?: DateOnly; division?: DivisionId; projectId?: ID; related?: Ref; subtasks: { id: ID; title: string; done: boolean }[]; dependsOn: ID[]; comments: { id: ID; by: ID; at: ISO; body: string }[]; createdAt: ISO; createdBy: ID; completedAt?: ISO; source?: 'manual' | 'automation' | 'template' }
export interface Project { id: ID; name: string; division: DivisionId; templateKey?: string; experienceId?: ID; status: 'active' | 'completed'; createdAt: ISO; ownerId: ID }
export interface ProjectTemplate { key: string; name: string; division: DivisionId; description: string; tasks: { title: string; offsetDays: number; priority: Priority; role: RoleId }[] }

export type AutomationEvent = 'application.submitted' | 'application.accepted' | 'experience.approaching' | 'payment.overdue' | 'pass.expiring' | 'contact.created' | 'attendance.recorded' | 'partial.abandoned'
export interface AutomationCondition { field: string; op: 'equals' | 'not-equals' | 'in' | 'gte' | 'lte'; value: string }
export type AutomationActionType = 'upsert-contact' | 'add-to-pipeline' | 'assign-reviewer' | 'prepare-email' | 'create-task' | 'create-participant' | 'update-capacity' | 'prepare-payment-instructions' | 'create-checklist' | 'notify' | 'flag-account' | 'update-opportunity'
export interface AutomationAction { id: ID; type: AutomationActionType; config: Record<string, string> }
export interface Automation { id: ID; name: string; description: string; trigger: AutomationEvent; conditions: AutomationCondition[]; actions: AutomationAction[]; enabled: boolean; createdAt: ISO; updatedAt: ISO; templateKey?: string }
export interface AutomationRun { id: ID; automationId: ID; event: AutomationEvent; subject?: Ref; status: 'success' | 'skipped' | 'error' | 'duplicate-prevented'; steps: { action: AutomationActionType; status: 'done' | 'skipped' | 'error' | 'preview'; detail: string }[]; at: ISO; idempotencyKey: string; test: boolean; error?: string }

export type ContentType = 'homepage' | 'experience' | 'event' | 'class-schedule' | 'division' | 'journal' | 'resource' | 'gallery' | 'testimonial' | 'faq'
export interface ContentRevision { id: ID; at: ISO; by: ID; title: string; body: string; excerpt: string; status: ContentEntry['status']; note: string }
export interface ContentEntry { id: ID; type: ContentType; title: string; slug: string; status: 'draft' | 'scheduled' | 'published' | 'archived'; excerpt: string; body: string; seo: { title: string; description: string }; authorId: ID; updatedAt: ISO; publishAt?: ISO; revisions: ContentRevision[]; linkedExperienceId?: ID; division?: DivisionId; order: number; fields?: Record<string, string> }

export interface InboxMessage { id: ID; from: 'contact' | 'team'; by?: ID; body: string; at: ISO; draft?: boolean }
export interface InboxThread { id: ID; contactId?: ID; name: string; email: string; category: 'retreats' | 'fitness' | 'football' | 'academy' | 'partnerships' | 'support'; division?: DivisionId; subject: string; status: 'open' | 'waiting' | 'resolved'; priority: 'low' | 'normal' | 'high'; assigneeId?: ID; channel: 'email' | 'website-form' | 'instagram-logged' | 'whatsapp-logged'; messages: InboxMessage[]; notes: { id: ID; by: ID; at: ISO; body: string }[]; taskIds: ID[]; updatedAt: ISO; unread: boolean }

export interface Notification { id: ID; kind: 'application' | 'event' | 'review' | 'task' | 'payment' | 'class' | 'pass' | 'content' | 'integration' | 'automation'; title: string; body: string; at: ISO; read: boolean; href: string; division?: DivisionId; dismissed?: boolean }
export interface AuditLog { id: ID; at: ISO; actorId: ID; action: string; entity: Ref & { label: string }; detail: string }
export interface Activity { id: ID; at: ISO; contactId?: ID; division?: DivisionId; type: string; label: string; related?: Ref; actorId?: ID }

export type IntegrationStatus = 'not-connected' | 'demo' | 'requires-configuration' | 'connection-error'
export interface Integration { id: ID; name: string; category: string; status: IntegrationStatus; description: string; replaces?: string; notes: string }
export interface SavedView { id: ID; module: string; name: string; query: Record<string, string>; createdBy: ID; shared: boolean }

export interface Settings {
  orgName: string; legalName: string; timezone: string; reportingCurrency: Currency
  fxToUSD: Record<Currency, number>; fxNote: string
  fiscalYearStart: number; weekStartsOn: 0 | 1
  retention: { applicationsMonths: number; partialSubmissionsDays: number; auditMonths: number; inactiveContactsMonths: number }
  notificationPrefs: Record<Notification['kind'], boolean>
  brand: { primary: string; accent: string; wordmark: string }
  divisions: Record<DivisionId, { enabled: boolean; managerId?: ID; defaultCurrency: Currency }>
  currentUserId: ID; viewAsRoleId?: RoleId
  theme: 'light' | 'dark' | 'system'
  sidebarCollapsed: boolean
  demoSeededAt: ISO; demoVersion: number
}

export type EntityType = 'contact' | 'experience' | 'application' | 'participant' | 'session' | 'invoice' | 'payment' | 'task' | 'campaign' | 'resource' | 'order' | 'content' | 'thread' | 'pass' | 'coaching' | 'football' | 'document' | 'automation' | 'email' | 'post' | 'user' | 'project' | 'expense' | 'partial' | 'segment'

export interface DB {
  divisions: Division[]; roles: Role[]; users: User[]
  contacts: Contact[]; notes: Note[]; internalNotes: InternalNote[]
  experiences: Experience[]; facilitators: Facilitator[]; locations: Location[]
  itineraryDays: ItineraryDay[]; activities: ActivityBlock[]
  applications: Application[]; partials: PartialSubmission[]
  participants: Participant[]; rooms: Room[]; transports: Transport[]
  sessions: Session[]; registrations: Registration[]; attendance: Attendance[]
  passTypes: PassType[]; passes: ClassPass[]; passUsage: PassUsage[]
  programmes: Programme[]; coachingClients: CoachingClient[]
  footballMembers: FootballMember[]; equipment: Equipment[]
  resources: Resource[]; orders: Order[]; entitlements: Entitlement[]
  invoices: Invoice[]; payments: Payment[]; refunds: Refund[]; expenses: Expense[]; discounts: Discount[]
  segments: Segment[]; campaigns: Campaign[]; emailTemplates: EmailTemplate[]; emailCampaigns: EmailCampaign[]
  communications: Communication[]; socialPosts: SocialPost[]
  documents: DocumentFile[]
  tasks: Task[]; projects: Project[]; projectTemplates: ProjectTemplate[]
  automations: Automation[]; automationRuns: AutomationRun[]
  content: ContentEntry[]
  threads: InboxThread[]
  notifications: Notification[]; audit: AuditLog[]; activity: Activity[]
  integrations: Integration[]; savedViews: SavedView[]
  recent: { type: EntityType; id: ID; label: string; href: string; at: ISO }[]
  settings: Settings
}
