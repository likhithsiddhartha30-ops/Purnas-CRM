import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { DollarSign, TrendingUp, Phone, Mail, Target, ArrowUpRight, CalendarDays, CheckSquare, Flame } from 'lucide-react'
import { useStore, money, annualized, timeAgo, fmtTime, sameDay } from '../store/store'
import { Page, Stagger, Item, Spotlight, AnimatedNumber, ActIcon, Check, UserAvatar, Avatar } from '../components/ui'

export default function Dashboard() {
  const { state, update } = useStore()
  const nav = useNavigate()
  const me = state.users.find((u) => u.id === state.me)
  const leadName = (id) => state.leads.find((l) => l.id === id)?.name

  const stats = useMemo(() => {
    const opps = state.opportunities
    const active = opps.filter((o) => !['won', 'lost'].includes(o.stage))
    const won = opps.filter((o) => o.stage === 'won')
    const lost = opps.filter((o) => o.stage === 'lost')
    const pipeline = active.reduce((s, o) => s + annualized(o), 0)
    const weighted = active.reduce((s, o) => s + annualized(o) * (o.confidence / 100), 0)
    const wonValue = won.reduce((s, o) => s + annualized(o), 0)
    const winRate = won.length + lost.length ? (won.length / (won.length + lost.length)) * 100 : 0
    const week = Date.now() - 7 * 864e5
    const calls = state.activities.filter((a) => a.type === 'call' && new Date(a.date) > week).length
    const emails = state.activities.filter((a) => a.type === 'email' && a.direction === 'outbound' && new Date(a.date) > week).length
    return { pipeline, weighted, wonValue, winRate, calls, emails, activeCount: active.length }
  }, [state.opportunities, state.activities])

  const chart = useMemo(() => {
    const days = []
    for (let i = 29; i >= 0; i--) {
      const d = new Date(Date.now() - i * 864e5)
      const acts = state.activities.filter((a) => sameDay(a.date, d))
      days.push({ day: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), Emails: acts.filter((a) => a.type === 'email').length, Calls: acts.filter((a) => a.type === 'call').length })
    }
    return days
  }, [state.activities])

  const myTasks = state.tasks.filter((t) => !t.done).sort((a, b) => new Date(a.due) - new Date(b.due)).slice(0, 6)
  const meetings = state.activities.filter((a) => a.type === 'meeting' && new Date(a.date) > Date.now() - 3600e3).sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 5)
  const feed = [...state.activities].filter((a) => new Date(a.date) <= Date.now()).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8)
  const hot = [...state.opportunities].filter((o) => ['negotiation', 'proposal'].includes(o.stage)).sort((a, b) => annualized(b) - annualized(a)).slice(0, 5)
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  const kpis = [
    { label: 'Open pipeline', value: stats.pipeline, fmt: (n) => money(n), icon: DollarSign, sub: `${stats.activeCount} active deals`, trend: '+12.4%' },
    { label: 'Weighted forecast', value: stats.weighted, fmt: (n) => money(n), icon: Target, sub: 'Confidence adjusted', trend: '+8.1%' },
    { label: 'Closed won', value: stats.wonValue, fmt: (n) => money(n), icon: TrendingUp, sub: `Win rate ${stats.winRate.toFixed(0)}%`, trend: '+21.9%' },
    { label: 'Activity this week', value: stats.calls + stats.emails, fmt: (n) => Math.round(n), icon: Flame, sub: `${stats.calls} calls · ${stats.emails} emails`, trend: '+5.2%' },
  ]

  return (
    <Page>
      <div className="page-head">
        <div>
          <motion.div className="h1" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
            {greet}, <span className="gradient-text">{me?.name.split(' ')[0]}</span> 👋
          </motion.div>
          <p>Here's what's happening with your pipeline today.</p>
        </div>
        <div className="row">
          <Link to="/inbox" className="btn"><Mail size={15} /> Open Inbox</Link>
          <Link to="/pipeline" className="btn primary"><ArrowUpRight size={15} /> View Pipeline</Link>
        </div>
      </div>

      <Stagger className="kpis">
        {kpis.map((k) => (
          <Item key={k.label}>
            <Spotlight className="kpi hover-lift">
              <div className="kpi-label"><div className="kpi-icon"><k.icon size={15} /></div>{k.label}</div>
              <div className="kpi-value"><AnimatedNumber value={k.value} format={k.fmt} /></div>
              <div className="kpi-sub"><span className="up">{k.trend}</span> · {k.sub}</div>
            </Spotlight>
          </Item>
        ))}
      </Stagger>

      <div className="grid-dash">
        <Stagger className="col" style={{ gap: 18 }}>
          <Item className="card">
            <div className="card-head">
              <div><div className="h2">Activity</div><div className="small dim">Last 30 days</div></div>
              <div className="row small">
                <span className="row" style={{ gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--orange)' }} />Emails</span>
                <span className="row" style={{ gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: 4, background: '#ffd2b0' }} />Calls</span>
              </div>
            </div>
            <div style={{ height: 260, padding: '16px 10px 6px 0' }}>
              <ResponsiveContainer>
                <AreaChart data={chart}>
                  <defs>
                    <linearGradient id="gE" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ff6a00" stopOpacity={0.5} /><stop offset="100%" stopColor="#ff6a00" stopOpacity={0} /></linearGradient>
                    <linearGradient id="gC" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ffd2b0" stopOpacity={0.3} /><stop offset="100%" stopColor="#ffd2b0" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} interval={4} />
                  <YAxis tickLine={false} axisLine={false} width={30} allowDecimals={false} />
                  <Tooltip content={<Tip />} />
                  <Area type="monotone" dataKey="Emails" stroke="#ff6a00" strokeWidth={2.5} fill="url(#gE)" animationDuration={1400} />
                  <Area type="monotone" dataKey="Calls" stroke="#ffd2b0" strokeWidth={2} fill="url(#gC)" animationDuration={1600} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Item>

          <Item className="card">
            <div className="card-head"><div className="h2">Hot deals</div><Link to="/pipeline" className="link small">Pipeline →</Link></div>
            <div style={{ padding: 8 }}>
              {hot.map((o, i) => (
                <motion.div key={o.id} className="palette-item" style={{ cursor: 'pointer' }} onClick={() => nav(`/leads/${o.leadId}`)} whileHover={{ x: 4 }} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0, transition: { delay: 0.3 + i * 0.06 } }}>
                  <Avatar name={leadName(o.leadId)} size={34} />
                  <div className="grow">
                    <div style={{ color: 'var(--text)', fontWeight: 600 }}>{leadName(o.leadId)}</div>
                    <div className="small dim">{state.oppStages.find((s) => s.id === o.stage)?.label} · closes {timeAgo(o.closeDate)}</div>
                  </div>
                  <div style={{ width: 120 }}>
                    <div className="progress"><motion.div initial={{ width: 0 }} animate={{ width: o.confidence + '%' }} transition={{ duration: 1, delay: 0.4 + i * 0.06 }} /></div>
                    <div className="small dim" style={{ marginTop: 4, textAlign: 'right' }}>{o.confidence}%</div>
                  </div>
                  <div style={{ fontWeight: 800, width: 90, textAlign: 'right', color: 'var(--text)' }}>{money(annualized(o))}</div>
                </motion.div>
              ))}
            </div>
          </Item>

          <Item className="card">
            <div className="card-head"><div className="h2">Recent activity</div></div>
            <div className="card-body" style={{ paddingTop: 6 }}>
              {feed.map((a) => (
                <Link key={a.id} to={`/leads/${a.leadId}`} className="row" style={{ padding: '10px 0', borderBottom: '1px solid #181818', gap: 12 }}>
                  <ActIcon type={a.type} size={30} />
                  <div className="grow">
                    <div className="ellipsis"><b>{leadName(a.leadId)}</b> <span className="muted">· {describe(a)}</span></div>
                    <div className="small dim ellipsis">{a.subject || a.title || a.body || a.outcome}</div>
                  </div>
                  <UserAvatar id={a.userId} size={22} />
                  <div className="small dim" style={{ width: 60, textAlign: 'right' }}>{timeAgo(a.date)}</div>
                </Link>
              ))}
            </div>
          </Item>
        </Stagger>

        <Stagger className="col" style={{ gap: 18 }}>
          <Item className="card">
            <div className="card-head"><div className="row"><CalendarDays size={16} className="orange" /><div className="h2">Upcoming meetings</div></div><Link to="/calendar" className="link small">Calendar →</Link></div>
            <div style={{ padding: 8 }}>
              {meetings.length === 0 && <div className="dim small" style={{ padding: 12 }}>No meetings scheduled.</div>}
              {meetings.map((m) => {
                const d = new Date(m.date)
                return (
                  <Link key={m.id} to={`/leads/${m.leadId}`} className="palette-item">
                    <div style={{ width: 44, textAlign: 'center', borderRadius: 10, background: 'var(--orange-dim)', padding: '4px 0' }}>
                      <div className="small orange" style={{ fontWeight: 700, fontSize: 10, textTransform: 'uppercase' }}>{d.toLocaleDateString('en-US', { month: 'short' })}</div>
                      <div style={{ fontWeight: 800, fontSize: 17, color: 'var(--text)' }}>{d.getDate()}</div>
                    </div>
                    <div className="grow">
                      <div className="ellipsis" style={{ color: 'var(--text)', fontWeight: 600 }}>{m.title}</div>
                      <div className="small dim">{fmtTime(m.date)} · {m.duration}m · {m.location}</div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </Item>

          <Item className="card">
            <div className="card-head"><div className="row"><CheckSquare size={16} className="orange" /><div className="h2">My tasks</div></div><Link to="/tasks" className="link small">All →</Link></div>
            <div style={{ padding: 8 }}>
              {myTasks.map((t) => {
                const overdue = new Date(t.due) < Date.now()
                return (
                  <motion.div layout key={t.id} className="palette-item" style={{ cursor: 'default' }}>
                    <Check on={t.done} onChange={(v) => update('tasks', t.id, { done: v })} />
                    <div className="grow">
                      <div className="ellipsis" style={{ color: 'var(--text)' }}>{t.text}</div>
                      <Link to={`/leads/${t.leadId}`} className="small dim">{leadName(t.leadId)}</Link>
                    </div>
                    <span className={'tag' + (overdue ? ' orange' : '')}>{overdue ? 'Overdue' : timeAgo(t.due)}</span>
                  </motion.div>
                )
              })}
            </div>
          </Item>

          <Item className="card">
            <div className="card-head"><div className="h2">Team quota</div><span className="small dim">This quarter</span></div>
            <div className="card-body col" style={{ gap: 16 }}>
              {state.users.map((u, i) => {
                const won = state.opportunities.filter((o) => o.ownerId === u.id && o.stage === 'won').reduce((s, o) => s + annualized(o), 0)
                const pct = Math.min(100, (won / u.quota) * 100)
                return (
                  <div key={u.id}>
                    <div className="row between small" style={{ marginBottom: 6 }}>
                      <span className="row" style={{ gap: 8 }}><UserAvatar id={u.id} size={22} /><b>{u.name}</b></span>
                      <span className="dim">{money(won, true)} / {money(u.quota, true)}</span>
                    </div>
                    <div className="progress"><motion.div initial={{ width: 0 }} animate={{ width: pct + '%' }} transition={{ duration: 1.2, delay: 0.2 + i * 0.1, ease: [0.22, 1, 0.36, 1] }} /></div>
                  </div>
                )
              })}
            </div>
          </Item>
        </Stagger>
      </div>
    </Page>
  )
}

export function describe(a) {
  if (a.type === 'email') return a.direction === 'inbound' ? 'Email received' : 'Email sent'
  if (a.type === 'call') return `Call · ${a.outcome}`
  if (a.type === 'sms') return a.direction === 'inbound' ? 'SMS received' : 'SMS sent'
  if (a.type === 'meeting') return 'Meeting'
  if (a.type === 'status') return 'Status change'
  return 'Note added'
}

export function Tip({ active, payload, label, money: isMoney }) {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tip">
      <div style={{ fontWeight: 700, marginBottom: 4 }}>{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="row" style={{ gap: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: 4, background: p.color || p.fill }} />
          <span className="muted">{p.name}:</span> <b>{isMoney ? money(p.value) : p.value}</b>
        </div>
      ))}
    </div>
  )
}
