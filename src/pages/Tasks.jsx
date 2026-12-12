import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Trash2, Pencil, CheckSquare, AlertTriangle, Sun, CalendarClock, CheckCheck } from 'lucide-react'
import { useStore, useUi, fmtDate, fmtTime, sameDay } from '../store/store'
import { Page, Check, Tabs, UserAvatar, Empty } from '../components/ui'

export default function Tasks() {
  const { state, update, remove } = useStore()
  const { openModal, toast } = useUi()
  const [tab, setTab] = useState('open')
  const [who, setWho] = useState('')

  const groups = useMemo(() => {
    let t = state.tasks.filter((x) => (!who || x.assigneeId === who))
    if (tab === 'open') t = t.filter((x) => !x.done)
    if (tab === 'done') t = t.filter((x) => x.done)
    t = [...t].sort((a, b) => new Date(a.due) - new Date(b.due))
    if (tab === 'done') return [{ key: 'done', label: 'Completed', icon: CheckCheck, items: t }]
    const now = new Date()
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    return [
      { key: 'overdue', label: 'Overdue', icon: AlertTriangle, items: t.filter((x) => !x.done && new Date(x.due) < startToday) },
      { key: 'today', label: 'Today', icon: Sun, items: t.filter((x) => sameDay(x.due, now)) },
      { key: 'upcoming', label: 'Upcoming', icon: CalendarClock, items: t.filter((x) => new Date(x.due) >= new Date(startToday.getTime() + 864e5)) },
      ...(tab === 'all' ? [{ key: 'past-done', label: 'Completed earlier', icon: CheckCheck, items: t.filter((x) => x.done && new Date(x.due) < startToday) }] : []),
    ]
  }, [state.tasks, tab, who])

  const openCount = state.tasks.filter((t) => !t.done).length
  const doneCount = state.tasks.filter((t) => t.done).length
  const pct = state.tasks.length ? (doneCount / state.tasks.length) * 100 : 0

  return (
    <Page>
      <div className="page-head">
        <div><div className="h1">Tasks</div><p>{openCount} open · {doneCount} completed</p></div>
        <div className="row">
          <select className="select" style={{ width: 170 }} value={who} onChange={(e) => setWho(e.target.value)}>
            <option value="">Everyone</option>
            {state.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
          <Tabs value={tab} onChange={setTab} tabs={[{ value: 'open', label: 'Open' }, { value: 'done', label: 'Done' }, { value: 'all', label: 'All' }]} />
          <button className="btn primary" onClick={() => openModal('task')}><Plus size={15} /> New Task</button>
        </div>
      </div>

      <div className="card pad" style={{ marginBottom: 18, padding: 16 }}>
        <div className="row between small" style={{ marginBottom: 8 }}><b>Completion</b><span className="orange" style={{ fontWeight: 700 }}>{pct.toFixed(0)}%</span></div>
        <div className="progress" style={{ height: 8 }}><motion.div initial={{ width: 0 }} animate={{ width: pct + '%' }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} /></div>
      </div>

      <div className="col" style={{ gap: 18 }}>
        {groups.filter((g) => g.items.length).map((g, gi) => (
          <motion.div key={g.key} className="card" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { delay: gi * 0.08 } }}>
            <div className="card-head">
              <div className="row"><g.icon size={16} color={g.key === 'overdue' ? 'var(--red)' : 'var(--orange)'} /><div className="h3">{g.label}</div><span className="tag">{g.items.length}</span></div>
            </div>
            <div style={{ padding: 6 }}>
              <AnimatePresence initial={false}>
                {g.items.map((t) => {
                  const lead = state.leads.find((l) => l.id === t.leadId)
                  return (
                    <motion.div key={t.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0, x: 40 }} transition={{ duration: 0.3 }} style={{ overflow: 'hidden' }}>
                      <div className="palette-item" style={{ cursor: 'default', opacity: t.done ? 0.5 : 1 }}>
                        <Check on={t.done} onChange={(v) => { update('tasks', t.id, { done: v }); v && toast('Task completed ✓') }} />
                        <div className="grow">
                          <div style={{ color: 'var(--text)', fontWeight: 500, textDecoration: t.done ? 'line-through' : 'none' }}>{t.text}</div>
                          {lead && <Link to={`/leads/${lead.id}`} className="small dim">{lead.name}</Link>}
                        </div>
                        <span className={'tag' + (g.key === 'overdue' ? ' orange' : '')}>{fmtDate(t.due)} · {fmtTime(t.due)}</span>
                        <UserAvatar id={t.assigneeId} size={24} />
                        <button className="btn ghost sm icon" onClick={() => openModal('task', { task: t })}><Pencil size={13} /></button>
                        <button className="btn ghost sm icon" onClick={() => { remove('tasks', t.id); toast('Task deleted') }}><Trash2 size={13} /></button>
                      </div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          </motion.div>
        ))}
        {groups.every((g) => !g.items.length) && <Empty icon={CheckSquare} title="All clear!" sub="No tasks here." />}
      </div>
    </Page>
  )
}
