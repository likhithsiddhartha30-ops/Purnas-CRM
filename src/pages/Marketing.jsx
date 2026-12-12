import { motion } from 'framer-motion'
import { Plus, Megaphone } from 'lucide-react'
import { useStore, useUi, useCrm, useReadOnly } from '../store/store'
import { money, pct, sum, day, ymd, fmtDate, uid, NEW_LEADS_DAYS, MARKETING_WEEKS } from '../store/model'
import { Page, PageHead, Stagger, Item, Kpi, Tag, ColumnChart, Empty } from '../components/ui'

export default function Marketing() {
  const { db, mutate } = useStore()
  const { openModal } = useUi()
  const { isWon, colorOf } = useCrm()
  const readOnly = useReadOnly('marketing')

  const campaignForm = (existing) => openModal({
    title: existing ? 'Edit campaign' : 'New campaign', readOnly, key: existing?.id || 'new-campaign',
    values: existing || {},
    fields: [
      { name: 'name', label: 'Campaign name', required: true, full: true },
      { name: 'channel', label: 'Channel', type: 'select', options: db.sources.map((s) => [s, s]), default: db.sources[0] },
      { name: 'start', label: 'Start date', type: 'date', default: day() },
      { name: 'spend', label: 'Spend (USD)', type: 'number', default: 0 },
      { name: 'impressions', label: 'Impressions', type: 'number', default: 0 },
      { name: 'clicks', label: 'Clicks', type: 'number', default: 0 },
      { name: 'leads', label: 'Leads', type: 'number', default: 0 },
    ],
    onSave: (data) => existing
      ? mutate((d) => { Object.assign(d.campaigns.find((c) => c.id === existing.id), data) })
      : mutate((d) => { d.campaigns.push({ id: uid(), ...data }) }, `New campaign: ${data.name}`),
    onDelete: existing && (() => mutate((d) => { d.campaigns = d.campaigns.filter((c) => c.id !== existing.id) })),
  })

  const wonBy = (c) => db.deals.filter((d) => d.contactId === c.id && isWon(d))
  const spend = sum(db.campaigns, (c) => c.spend), campaignLeads = sum(db.campaigns, (c) => c.leads)
  const converted = db.contacts.filter((c) => wonBy(c).length).length

  const now = new Date(), monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))
  const weeks = Array.from({ length: MARKETING_WEEKS }, (_, i) => {
    const start = new Date(monday); start.setDate(start.getDate() - (MARKETING_WEEKS - 1 - i) * 7)
    const end = new Date(start); end.setDate(end.getDate() + 7)
    return { label: `Week of ${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`, short: `${start.getMonth() + 1}/${start.getDate()}`, value: db.contacts.filter((c) => c.created >= ymd(start) && c.created < ymd(end)).length }
  })
  const thisWeek = weeks[weeks.length - 1].value, lastWeek = weeks[weeks.length - 2].value

  const sources = [...new Set([...db.sources, ...db.contacts.map((c) => c.source)])]
  const rows = sources.map((s) => {
    const leads = db.contacts.filter((c) => c.source === s)
    const won = leads.filter((c) => wonBy(c).length)
    return { s, leads: leads.length, won: won.length, revenue: sum(leads.flatMap(wonBy), (d) => d.value) }
  }).sort((a, b) => b.leads - a.leads)
  const maxLeads = Math.max(1, ...rows.map((r) => r.leads))

  return (
    <Page>
      <PageHead eyebrow="Marketing Analytics" title="Where your leads" glow="come from">
        {!readOnly && <button className="btn primary" onClick={() => campaignForm()}><Plus size={15} /> New campaign</button>}
      </PageHead>

      <Stagger className="kpis">
        <Kpi label={`New leads · ${NEW_LEADS_DAYS} days`} value={db.contacts.filter((c) => c.created >= day(-NEW_LEADS_DAYS)).length} sub={`${thisWeek} this week, ${lastWeek} last week`} />
        <Kpi label="Ad spend" value={spend} format={money} sub={`${db.campaigns.length} campaigns`} />
        <Kpi label="Cost per lead" value={campaignLeads ? money(spend / campaignLeads) : '—'} sub={`${campaignLeads} leads from campaigns`} />
        <Kpi label="Lead → client" value={pct(converted / Math.max(1, db.contacts.length))} sub={`${converted} of ${db.contacts.length} leads bought`} />
      </Stagger>

      <Stagger className="grid-2col">
        <Item className="card">
          <div className="card-head"><div className="h2">New leads per week</div><span className="small dim">Last {MARKETING_WEEKS} weeks</span></div>
          <div className="card-body"><ColumnChart points={weeks} format={(v) => `${v} lead${v === 1 ? '' : 's'}`} /></div>
        </Item>
        <Item className="card">
          <div className="card-head"><div className="h2">Lead sources</div></div>
          <div className="table-wrap"><table className="table plain">
            <thead><tr><th>Source</th><th>Leads</th><th className="num">Clients</th><th className="num">Conv.</th><th className="num">Revenue</th></tr></thead>
            <tbody>{rows.map((r, i) => (
              <tr key={r.s}>
                <td><Tag kind="sources" name={r.s} /></td>
                <td style={{ width: '32%' }}><div className="row"><div className="progress grow"><motion.div style={{ background: colorOf('sources', r.s) }} initial={{ width: 0 }} animate={{ width: `${(r.leads / maxLeads) * 100}%` }} transition={{ duration: 0.9, delay: i * 0.05 }} /></div><span className="num">{r.leads}</span></div></td>
                <td className="num">{r.won}</td><td className="num">{r.leads ? pct(r.won / r.leads) : '—'}</td><td className="num">{money(r.revenue)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </Item>
      </Stagger>

      <motion.div className="card" style={{ marginTop: 18 }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.2 } }}>
        <div className="card-head"><div className="h2">Campaigns</div><span className="small dim">Click a row to {readOnly ? 'view' : 'edit'}</span></div>
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Campaign</th><th>Channel</th><th className="num">Spend</th><th className="num">Impressions</th><th className="num">Clicks</th><th className="num">CTR</th><th className="num">Leads</th><th className="num">Cost / lead</th></tr></thead>
          <tbody>{db.campaigns.slice().sort((a, b) => (b.start || '').localeCompare(a.start || '')).map((c) => (
            <tr key={c.id} onClick={() => campaignForm(c)}>
              <td><div style={{ fontWeight: 600 }}>{c.name}</div><div className="small dim">Started {fmtDate(c.start)}</div></td>
              <td><Tag kind="sources" name={c.channel} /></td><td className="num">{money(c.spend)}</td>
              <td className="num">{Number(c.impressions).toLocaleString()}</td><td className="num">{Number(c.clicks).toLocaleString()}</td>
              <td className="num">{c.impressions ? (c.clicks / c.impressions * 100).toFixed(1) + '%' : '—'}</td>
              <td className="num">{c.leads}</td><td className="num">{c.leads && c.spend ? money(c.spend / c.leads) : '—'}</td>
            </tr>
          ))}</tbody>
        </table>{!db.campaigns.length && <Empty icon={Megaphone} title="No campaigns yet." />}</div>
      </motion.div>
    </Page>
  )
}
