import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { useStore, useCrm } from '../store/store'
import { money, sum, day, ymd, ago, dueInfo, relDay, fmtTime, NEW_LEADS_DAYS } from '../store/model'
import { Page, PageHead, Stagger, Item, Kpi, Tag, Person, Due, BarRow, Empty } from '../components/ui'

export default function Overview() {
  const { db, user, canSee } = useStore()
  const { isOpen, isWon, colorOf, contactName } = useCrm()
  const open = db.deals.filter(isOpen)
  const won = db.deals.filter(isWon)
  const pending = db.tasks.filter((t) => !t.done)
  const dueToday = pending.filter((t) => t.due && t.due <= day())
  const byStage = db.stages.map((s) => [s, db.deals.filter((d) => d.stage === s).length])
  const max = Math.max(1, ...byStage.map(([, v]) => v))
  const callsToday = db.calls.filter((c) => c.date === day() && c.status === 'Scheduled')
  const wonThisMonth = won.filter((d) => (d.close || '').startsWith(ymd(new Date()).slice(0, 7)))
  const up = pending.slice().sort((a, b) => (a.due || '9').localeCompare(b.due || '9')).slice(0, 5)
  const nextCalls = db.calls.filter((c) => c.status === 'Scheduled' && c.date >= day()).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 4)
  const recent = db.contacts.slice().sort((a, b) => b.created.localeCompare(a.created)).slice(0, 5)

  const kpis = [
    { label: 'Open pipeline', value: sum(open, (d) => d.value), format: money, sub: `${open.length} active deals` },
    { label: 'Revenue won', value: sum(won, (d) => d.value), format: money, sub: `${won.length} closed` },
    { label: 'Leads', value: db.contacts.length, sub: `${db.contacts.filter((c) => c.created >= day(-NEW_LEADS_DAYS)).length} new in ${NEW_LEADS_DAYS} days` },
    canSee('calendar')
      ? { label: 'Calls today', value: callsToday.length, sub: `${dueToday.length} tasks due now` }
      : { label: 'Won this month', value: sum(wonThisMonth, (d) => d.value), format: money, sub: `${wonThisMonth.length} deals` },
  ]

  return (
    <Page>
      <PageHead eyebrow="Overview" title="Every lead is only" glow="the beginning">
        {canSee('pipeline') && <Link to="/pipeline" className="btn primary">Open pipeline <ArrowRight size={15} /></Link>}
      </PageHead>

      <Stagger className="kpis">{kpis.map((k) => <Kpi key={k.label} {...k} />)}</Stagger>

      <Stagger className="grid-2col">
        <Item className="card">
          <div className="card-head"><div className="h2">Pipeline by stage</div>{canSee('pipeline') && <Link to="/pipeline" className="link small">View board</Link>}</div>
          <div className="card-body col" style={{ gap: 12 }}>
            {byStage.map(([s, v]) => <BarRow key={s} label={s} color={colorOf('stages', s)} value={v} max={max} />)}
          </div>
        </Item>
        {canSee('calendar') && (
          <Item className="card">
            <div className="card-head"><div className="h2">Next calls</div><Link to="/calendar" className="link small">Calendar</Link></div>
            <div className="list">
              {nextCalls.length ? nextCalls.map((c) => (
                <div key={c.id} className="list-item"><div className="grow"><Person name={contactName(c.contactId)} meta={c.type} /></div><span className="small muted">{relDay(c.date)} · {fmtTime(c.time)}</span></div>
              )) : <Empty title="No calls booked." />}
            </div>
          </Item>
        )}
        <Item className="card">
          <div className="card-head"><div className="h2">Newest leads</div>{canSee('leads') && <Link to="/leads" className="link small">All leads</Link>}</div>
          <div className="list">
            {recent.length ? recent.map((c) => (
              <div key={c.id} className="list-item"><div className="grow"><Person name={c.name} meta={[c.company, c.source].filter(Boolean).join(' · ')} /></div><Tag kind="statuses" name={c.status} /></div>
            )) : <Empty title="No leads yet." />}
          </div>
        </Item>
        {canSee('tasks') && (
          <Item className="card">
            <div className="card-head"><div className="h2">Up next</div><Link to="/tasks" className="link small">All tasks</Link></div>
            <div className="list">
              {up.length ? up.map((t) => (
                <div key={t.id} className="list-item"><div className="grow"><div>{t.title}</div><div className="small dim">{contactName(t.contactId)}</div></div><Due info={dueInfo(t.due)} /></div>
              )) : <Empty title="Nothing due. Enjoy the quiet." />}
            </div>
          </Item>
        )}
        {user.role !== 'client' && (
          <Item className="card full-span">
            <div className="card-head"><div className="h2">Recent activity</div></div>
            <div className="list">
              {db.activity.length ? db.activity.slice(0, 6).map((a, i) => (
                <motion.div key={a.id} className="list-item" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0, transition: { delay: 0.2 + i * 0.04 } }}>
                  <span className="pulse-dot" /><div className="grow">{a.text}</div><span className="small dim">{ago(a.at)}</span>
                </motion.div>
              )) : <Empty title="No activity yet." />}
            </div>
          </Item>
        )}
      </Stagger>
    </Page>
  )
}
