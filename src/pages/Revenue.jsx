import { motion } from 'framer-motion'
import { Pencil } from 'lucide-react'
import { useStore, useUi, useCrm } from '../store/store'
import { money, pct, sum, ymd, fmtDate, REVENUE_MONTHS, TOP_CLIENTS_MAX } from '../store/model'
import { Page, PageHead, Stagger, Item, Kpi, Tag, Person, ColumnChart, AnimatedNumber, Empty, ease } from '../components/ui'

export default function Revenue() {
  const { db, mutate, can } = useStore()
  const { openModal } = useUi()
  const { isWon, isOpen, stageType, contactName, contactOf } = useCrm()
  const won = db.deals.filter(isWon)
  const open = db.deals.filter(isOpen)
  const active = db.stages.filter((s) => stageType(s) === 'Active')
  const prob = (stage) => (active.indexOf(stage) + 1) / (active.length + 1) // earlier Active stages are less likely to close
  const thisMonth = sum(won.filter((d) => (d.close || '').startsWith(ymd(new Date()).slice(0, 7))), (d) => d.value)
  const goal = db.revenueGoal
  const months = Array.from({ length: REVENUE_MONTHS }, (_, i) => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (REVENUE_MONTHS - 1 - i))
    const key = ymd(d).slice(0, 7)
    return { label: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), short: d.toLocaleDateString('en-US', { month: 'short' }), value: sum(won.filter((x) => (x.close || '').startsWith(key)), (x) => x.value) }
  })
  const weighted = sum(open, (d) => d.value * prob(d.stage))
  const byClient = {}
  won.forEach((d) => { byClient[d.contactId] = (byClient[d.contactId] || 0) + d.value })
  const top = Object.entries(byClient).sort((a, b) => b[1] - a[1]).slice(0, TOP_CLIENTS_MAX)

  const editGoal = () => openModal({
    title: 'Monthly revenue goal', key: 'goal', values: { goal }, saveLabel: 'Save goal',
    fields: [{ name: 'goal', label: 'Goal (USD per month)', type: 'number', full: true }],
    onSave: ({ goal }) => mutate((d) => { d.revenueGoal = Math.max(1, goal) }),
  })
  const progress = Math.min(100, (thisMonth / goal) * 100)

  return (
    <Page>
      <PageHead eyebrow="Revenue" title="What the work" glow="brings in" />

      <motion.div className="card pad goal-card" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <div className="small muted">{new Date().toLocaleDateString('en-US', { month: 'long' })} so far</div>
        <div className="row wrap" style={{ alignItems: 'baseline', margin: '6px 0 14px' }}>
          <span className="kpi-value" style={{ fontSize: 40, marginTop: 0 }}><AnimatedNumber value={thisMonth} format={money} /></span>
          <span className="muted">of {money(goal)} goal</span>
          <span className="grow" />
          {can('workspace') && <button className="btn sm" onClick={editGoal}><Pencil size={12} /> Edit goal</button>}
        </div>
        <div className="progress" style={{ height: 10 }} role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
          <motion.div initial={{ width: 0 }} animate={{ width: progress + '%' }} transition={{ duration: 1.2, ease }} />
        </div>
        <div className="small muted" style={{ marginTop: 8 }}>{thisMonth >= goal ? 'Goal reached — nice work. 🎉' : `${money(goal - thisMonth)} to go`}</div>
      </motion.div>

      <Stagger className="kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 18 }}>
        <Kpi label="Total won" value={sum(won, (d) => d.value)} format={money} sub={`${won.length} deals`} />
        <Kpi label="Average deal" value={sum(won, (d) => d.value) / Math.max(1, won.length)} format={money} sub="Across won deals" />
        <Kpi label="Weighted forecast" value={weighted} format={money} sub={`From ${money(sum(open, (d) => d.value))} open`} />
      </Stagger>

      <Stagger className="col" style={{ gap: 18 }}>
        <Item className="card">
          <div className="card-head"><div className="h2">Revenue by month</div><span className="small dim">Won deals by close date · last {REVENUE_MONTHS} months</span></div>
          <div className="card-body"><ColumnChart points={months} format={money} goal={goal} /></div>
        </Item>
        <div className="grid-2col">
          <Item className="card">
            <div className="card-head"><div className="h2">Forecast</div><span className="small dim">Open deals weighted by stage</span></div>
            <div className="table-wrap"><table className="table plain">
              <thead><tr><th>Stage</th><th className="num">Deals</th><th className="num">Value</th><th className="num">Chance</th><th className="num">Weighted</th></tr></thead>
              <tbody>
                {active.map((s) => {
                  const deals = open.filter((d) => d.stage === s), value = sum(deals, (d) => d.value)
                  return <tr key={s}><td><Tag kind="stages" name={s} /></td><td className="num">{deals.length}</td><td className="num">{money(value)}</td><td className="num">{pct(prob(s))}</td><td className="num">{money(value * prob(s))}</td></tr>
                })}
                <tr className="total-row"><td>Total</td><td className="num">{open.length}</td><td className="num">{money(sum(open, (d) => d.value))}</td><td /><td className="num">{money(weighted)}</td></tr>
              </tbody>
            </table></div>
          </Item>
          <Item className="card">
            <div className="card-head"><div className="h2">Top clients</div></div>
            <div className="list">
              {top.length ? top.map(([id, v]) => <div key={id} className="list-item"><div className="grow"><Person name={contactName(id)} meta={contactOf(id)?.company} /></div><b className="num">{money(v)}</b></div>) : <Empty title="No won deals yet." />}
            </div>
          </Item>
        </div>
        <Item className="card">
          <div className="card-head"><div className="h2">Won deals</div></div>
          <div className="table-wrap"><table className="table plain">
            <thead><tr><th>Deal</th><th>Client</th><th>Closed</th><th className="num">Paid upfront</th><th className="num">Value</th></tr></thead>
            <tbody>{won.slice().sort((a, b) => (b.close || '').localeCompare(a.close || '')).map((d) => (
              <tr key={d.id}><td style={{ fontWeight: 600 }}>{d.title}</td><td>{contactName(d.contactId)}</td><td className="muted">{fmtDate(d.close, { month: 'short', day: 'numeric', year: 'numeric' })}</td><td className="num muted">{money(d.paidUpfront)}{d.paymentMethod ? ` · ${d.paymentMethod}` : ''}</td><td className="num" style={{ fontWeight: 700 }}>{money(d.value)}</td></tr>
            ))}</tbody>
          </table>{!won.length && <Empty title="No won deals yet." />}</div>
        </Item>
      </Stagger>
    </Page>
  )
}
