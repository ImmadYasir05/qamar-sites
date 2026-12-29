import type { PageProps } from '@/shell/routes'
import { setQuery } from '@/lib/router'
import { useDB } from '@/data/db'
import { finance } from '@/services'
import { PageHeader, Tabs, Btn, A } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { FinStyles, FilterBar, useFilters, type FilterKey, type PeriodChoice } from './shared'
import { OverviewTab } from './OverviewTab'
import { TransactionsTab, InvoicesTab, OutstandingTab, RefundsTab } from './ListTabs'
import { ExpensesTab } from './ExpensesTab'
import { ReportsTab } from './ReportsTab'
import { InvoiceDrawer, PaymentDrawer } from './Drawers'

type Tab = 'overview' | 'transactions' | 'invoices' | 'outstanding' | 'expenses' | 'refunds' | 'reports'
const TABS: Tab[] = ['overview', 'transactions', 'invoices', 'outstanding', 'expenses', 'refunds', 'reports']
const LABEL: Record<Tab, string> = { overview: 'Overview', transactions: 'Transactions', invoices: 'Invoices', outstanding: 'Outstanding', expenses: 'Expenses', refunds: 'Refunds', reports: 'Reports' }
const SHOW: Record<Tab, FilterKey[]> = {
  overview: ['period', 'division', 'experience', 'customer'],
  transactions: ['period', 'division', 'experience', 'customer', 'payStatus', 'kind', 'method'],
  invoices: ['period', 'division', 'experience', 'customer', 'invStatus'],
  outstanding: ['division', 'experience', 'customer'],
  expenses: ['period', 'division', 'experience', 'category', 'expStatus'],
  refunds: ['period', 'division', 'experience', 'customer'],
  reports: ['period', 'division', 'experience', 'expStatus'],
}
const DEFAULT_PERIOD: Record<Tab, PeriodChoice> = { overview: 'year', transactions: 'all', invoices: 'all', outstanding: 'all', expenses: 'all', refunds: 'all', reports: 'year' }

export default function Finance({ query }: PageProps) {
  const q0 = query.get('tab'); const q = (q0 === 'payments' ? 'transactions' : q0) as Tab | null
  const tab: Tab = q && TABS.includes(q) ? q : 'overview'
  const f = useFilters(query, DEFAULT_PERIOD[tab])
  const counts = useDB(d => ({ tx: d.payments.length, inv: d.invoices.length, out: finance.outstanding(d).length, overdue: finance.outstandingTotal(d).overdue.length, ex: d.expenses.length, rf: d.refunds.length }))
  const invoiceId = query.get('invoice')
  const payId = query.get('pay')
  const changeTab = (t: Tab) => setQuery({ tab: t === 'overview' ? undefined : t, status: undefined, kind: undefined, method: undefined, cat: undefined, est: undefined, invoice: undefined, pay: undefined }, false)
  const tabCount: Partial<Record<Tab, number>> = { transactions: counts.tx, invoices: counts.inv, outstanding: counts.out, expenses: counts.ex, refunds: counts.rf }

  return <>
    <FinStyles />
    <PageHeader title="Finance" crumbs={[{ label: 'Overview', to: '/overview' }, { label: 'Finance' }]}
      sub="Operational financial reporting for retreats, events, classes and the Academy. Not certified accounting."
      actions={<><Btn icon="chart" onClick={() => changeTab('reports')}>Reports</Btn><Btn variant="primary" icon="plus" perm="finance.write" to="/finance/invoices/new">New invoice</Btn></>}
      meta={counts.overdue > 0 ? <A to="/finance?tab=outstanding" className="small"><span style={{ color: 'var(--bad)' }}>{counts.overdue} overdue balance{counts.overdue > 1 ? 's' : ''}</span></A> : undefined} />
    <div className="fin-banner" role="note"><Icon name="shield" /><span><strong>Demonstration finance:</strong> every figure is fictional. Production payment status comes only from verified Stripe webhooks.</span></div>
    <Tabs tabs={TABS.map(t => ({ id: t, label: LABEL[t], count: tabCount[t] }))} value={tab} onChange={changeTab} />
    <FilterBar f={f} show={SHOW[tab]} query={query} />
    {tab === 'overview' && <OverviewTab f={f} />}
    {tab === 'transactions' && <TransactionsTab f={f} />}
    {tab === 'invoices' && <InvoicesTab f={f} />}
    {tab === 'outstanding' && <OutstandingTab f={f} />}
    {tab === 'expenses' && <ExpensesTab f={f} />}
    {tab === 'refunds' && <RefundsTab f={f} />}
    {tab === 'reports' && <ReportsTab f={f} />}

    <div className="panel mt24" style={{ padding: '12px 14px' }}>
      <div className="eyebrow mb8">Integration boundaries</div>
      <div className="grid g3 small">
        <div><div className="strong">Stripe · demo mode</div><div className="muted">Payments and refunds here are simulated. In production, status changes arrive only through verified Stripe webhooks on the server; the browser never marks a live payment as paid. No card data is stored.</div></div>
        <div><div className="strong">Accounting software · not connected</div><div className="muted">Invoices, payments and expenses would sync to the chosen accounting system once it is approved and configured.</div></div>
        <div><div className="strong">Currencies</div><div className="muted">Amounts keep their original currency. USD figures are converted at fixed demo rates and labelled as such.</div></div>
      </div>
      <div className="mt12"><A to="/settings?tab=integrations" className="small strong">Review integrations in Settings</A></div>
    </div>

    {invoiceId && <InvoiceDrawer id={invoiceId} onClose={() => setQuery({ invoice: undefined })} />}
    {payId && !invoiceId && <PaymentDrawer id={payId} onClose={() => setQuery({ pay: undefined })} />}
  </>
}
