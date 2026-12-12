import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, LineChart, Line } from 'recharts'
import { Trophy, Phone, Mail, Clock, TrendingUp } from 'lucide-react'
import { useStore, money, annualized, fmtDur } from '../store/store'
import { Page, Tabs, UserAvatar, Stagger, Item, AnimatedNumber } from '../components/ui'
import { Tip } from './Dashboard'

const ORANGES = ['#ff6a00', '#ff8f3d', '#ffb27a', '#ffd2b0', '#ffb020', '#8a8a8a']

export default function Reports() {
  const { state } = useStore()
  const [range, setRange] = useState(30)
  const since = Date.now() - range * 864e5
  const acts = useMemo(() => state.activities.filter((a) => new Date(a.date) >= since && new Date(a.date) <= Date.now()), [state.activities, since])

  const byUser = state.users.map((u) => {
    const mine = acts.filter((a) => a.userId === u.id)
    const calls = mine.filter((a) => a.type === 'call')
    return {
      ...u,
      first: u.name.split(' ')[0],
      Emails: mine.filter((a) => a.type === 'email' && a.direction === 'outbound').length,
      Calls: calls.length,
      SMS: mine.filter((a) => a.type === 'sms' && a.direction === 'outbound').length,
      Notes: mine.filter((a) => a.type === 'note').length,
      talk: calls.reduce((s, a) => s + (a.duration || 0), 0),
      won: state.opportunities.filter((o) => o.ownerId === u.id && o.stage === 'won').reduce((s, o) => s + annualized(o), 0),
      pipeline: state.opportunities.filter((o) => o.ownerId === u.id && !['won', 'lost'].includes(o.stage)).reduce((s, o) => s + annualized(o), 0),
    }
  })
  const funnel = state.oppStages.filter((s) => s.type !== 'lost').map((s) => ({ name: s.label, value: state.opportunities.filter((o) => o.stage === s.id).reduce((x, o) => x + annualized(o), 0), count: state.opportunities.filter((o) => o.stage === s.id).length }))
  const statusMix = state.leadStatuses.map((s) => ({ name: s.label, value: state.leads.filter((l) => l.status === s.id).length, color: s.color }))
  const sources = Object.entries(state.leads.reduce((m, l) => ({ ...m, [l.source || 'Other']: (m[l.source || 'Other'] || 0) + 1 }), {})).map(([name, value]) => ({ name, value }))
  const forecast = useMemo(() => {
    const out = []
    for (let i = 0; i < 6; i++) {
      const d = new Date(); d.setMonth(d.getMonth() + i - 2, 1)
      const m = d.getMonth(), y = d.getFullYear()
      const inM = state.opportunities.filter((o) => { const c = new Date(o.closeDate); return c.getMonth() === m && c.getFullYear() === y })
      out.push({ month: d.toLocaleDateString('en-US', { month: 'short' }), Won: inM.filter((o) => o.stage === 'won').reduce((s, o) => s + annualized(o), 0), Weighted: Math.round(inM.filter((o) => !['won', 'lost'].includes(o.stage)).reduce((s, o) => s + annualized(o) * o.confidence / 100, 0)) })
    }
    return out
  }, [state.opportunities])

  const totals = {
    calls: acts.filter((a) => a.type === 'call').length,
    emails: acts.filter((a) => a.type === 'email' && a.direction === 'outbound').length,
    talk: acts.filter((a) => a.type === 'call').reduce((s, a) => s + (a.duration || 0), 0),
    replies: acts.filter((a) => a.type === 'email' && a.direction === 'inbound').length,
  }
  const maxWon = Math.max(...byUser.map((u) => u.won), 1)

  return (
    <Page>
      <div className="page-head">
        <div><div className="h1">Reports</div><p>Activity, pipeline and team performance.</p></div>
        <Tabs value={range} onChange={setRange} tabs={[{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }, { value: 90, label: '90 days' }]} />
      </div>

      <Stagger className="kpis">
        {[['Calls made', totals.calls, Phone, (n) => Math.round(n)], ['Emails sent', totals.emails, Mail, (n) => Math.round(n)], ['Talk time', totals.talk, Clock, (n) => fmtDur(Math.round(n))], ['Replies received', totals.replies, TrendingUp, (n) => Math.round(n)]].map(([l, v, I, f]) => (
          <Item key={l} className="card kpi hover-lift">
            <div className="kpi-label"><div className="kpi-icon"><I size={15} /></div>{l}</div>
            <div className="kpi-value"><AnimatedNumber value={v} format={f} /></div>
          </Item>
        ))}
      </Stagger>

      <Stagger className="grid-dash" style={{ marginBottom: 18 }}>
        <Item className="card">
          <div className="card-head"><div className="h2">Activity by rep</div></div>
          <div style={{ height: 300, padding: '16px 10px 6px 0' }}>
            <ResponsiveContainer>
              <BarChart data={byUser} barGap={4}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="first" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} width={30} />
                <Tooltip content={<Tip />} />
                <Bar dataKey="Emails" stackId="a" fill="#ff6a00" radius={[0, 0, 0, 0]} animationDuration={1200} />
                <Bar dataKey="Calls" stackId="a" fill="#ff8f3d" animationDuration={1200} />
                <Bar dataKey="SMS" stackId="a" fill="#ffb27a" animationDuration={1200} />
                <Bar dataKey="Notes" stackId="a" fill="#ffd2b0" radius={[6, 6, 0, 0]} animationDuration={1200} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Item>
        <Item className="card">
          <div className="card-head"><div className="h2">Lead status</div></div>
          <div style={{ height: 220 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={statusMix} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3} stroke="none" animationDuration={1200}>
                  {statusMix.map((s) => <Cell key={s.name} fill={s.color} />)}
                </Pie>
                <Tooltip content={<Tip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="row wrap small" style={{ padding: '0 20px 18px', gap: 12 }}>
            {statusMix.map((s) => <span key={s.name} className="row" style={{ gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: 4, background: s.color }} />{s.name} <b>{s.value}</b></span>)}
          </div>
        </Item>
      </Stagger>

      <Stagger className="grid-dash" style={{ marginBottom: 18 }}>
        <Item className="card">
          <div className="card-head"><div className="h2">Revenue forecast</div><span className="small dim">Won vs weighted pipeline by close month</span></div>
          <div style={{ height: 280, padding: '16px 10px 6px 0' }}>
            <ResponsiveContainer>
              <LineChart data={forecast}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} width={60} tickFormatter={(v) => money(v, true)} />
                <Tooltip content={<Tip money />} />
                <Line type="monotone" dataKey="Won" stroke="#3ddc84" strokeWidth={2.5} dot={{ r: 4 }} animationDuration={1400} />
                <Line type="monotone" dataKey="Weighted" stroke="#ff6a00" strokeWidth={2.5} strokeDasharray="6 4" dot={{ r: 4 }} animationDuration={1600} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Item>
        <Item className="card">
          <div className="card-head"><div className="h2">Pipeline funnel</div></div>
          <div className="card-body col" style={{ gap: 10 }}>
            {funnel.map((f, i) => {
              const max = Math.max(...funnel.map((x) => x.value), 1)
              return (
                <div key={f.name}>
                  <div className="row between small" style={{ marginBottom: 4 }}><span>{f.name} <span className="dim">({f.count})</span></span><b>{money(f.value, true)}</b></div>
                  <div style={{ height: 22, background: 'var(--bg-3)', borderRadius: 6, overflow: 'hidden' }}>
                    <motion.div initial={{ width: 0 }} animate={{ width: `${(f.value / max) * 100}%` }} transition={{ duration: 1, delay: 0.2 + i * 0.08, ease: [0.22, 1, 0.36, 1] }} style={{ height: '100%', background: `linear-gradient(90deg, ${ORANGES[i]}, ${ORANGES[i]}99)`, borderRadius: 6 }} />
                  </div>
                </div>
              )
            })}
          </div>
        </Item>
      </Stagger>

      <Stagger className="grid-dash">
        <Item className="card">
          <div className="card-head"><div className="row"><Trophy size={16} className="orange" /><div className="h2">Leaderboard</div></div></div>
          <table className="table">
            <thead><tr><th>#</th><th>Rep</th><th>Closed won</th><th>Open pipeline</th><th>Calls</th><th>Talk time</th><th>Emails</th></tr></thead>
            <tbody>
              {[...byUser].sort((a, b) => b.won - a.won).map((u, i) => (
                <motion.tr key={u.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0, transition: { delay: 0.3 + i * 0.07 } }} style={{ cursor: 'default' }}>
                  <td>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</td>
                  <td><div className="row"><UserAvatar id={u.id} size={26} /><b>{u.name}</b></div></td>
                  <td style={{ width: 200 }}>
                    <div className="row"><div className="progress grow"><motion.div initial={{ width: 0 }} animate={{ width: `${(u.won / maxWon) * 100}%` }} transition={{ duration: 1, delay: 0.4 + i * 0.07 }} /></div><b>{money(u.won, true)}</b></div>
                  </td>
                  <td className="muted">{money(u.pipeline, true)}</td>
                  <td>{u.Calls}</td><td className="muted">{fmtDur(u.talk)}</td><td>{u.Emails}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </Item>
        <Item className="card">
          <div className="card-head"><div className="h2">Lead sources</div></div>
          <div style={{ height: 260, padding: '10px 10px 10px 0' }}>
            <ResponsiveContainer>
              <BarChart data={sources} layout="vertical">
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={100} />
                <Tooltip content={<Tip />} />
                <Bar dataKey="value" name="Leads" radius={[0, 6, 6, 0]} animationDuration={1200}>
                  {sources.map((s, i) => <Cell key={s.name} fill={ORANGES[i % ORANGES.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Item>
      </Stagger>
    </Page>
  )
}
