import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, Plus, Video, MapPin, Phone } from 'lucide-react'
import { useStore, useUi, sameDay, fmtTime, fmtDate } from '../store/store'
import { Page, ActIcon } from '../components/ui'

export default function Calendar() {
  const { state } = useStore()
  const { openModal } = useUi()
  const nav = useNavigate()
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [dir, setDir] = useState(0)
  const [picked, setPicked] = useState(new Date())

  const days = useMemo(() => {
    const start = new Date(cursor)
    start.setDate(1 - start.getDay())
    return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
  }, [cursor])

  const events = useMemo(() => [
    ...state.activities.filter((a) => a.type === 'meeting').map((a) => ({ ...a, kind: 'meeting' })),
    ...state.tasks.filter((t) => !t.done).map((t) => ({ ...t, kind: 'task', title: t.text, date: t.due })),
  ], [state.activities, state.tasks])

  const move = (n) => { setDir(n); setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1)) }
  const dayEvents = (d) => events.filter((e) => sameDay(e.date, d)).sort((a, b) => new Date(a.date) - new Date(b.date))
  const pickedEvents = dayEvents(picked)
  const LocIcon = (l) => (l === 'Phone' ? Phone : l === 'Office' ? MapPin : Video)

  return (
    <Page>
      <div className="page-head">
        <div><div className="h1">Calendar</div><p>Meetings and tasks across your team.</p></div>
        <div className="row">
          <button className="btn" onClick={() => { const d = new Date(); setCursor(new Date(d.getFullYear(), d.getMonth(), 1)); setPicked(d) }}>Today</button>
          <button className="btn icon" onClick={() => move(-1)}><ChevronLeft size={16} /></button>
          <div className="h2" style={{ width: 170, textAlign: 'center' }}>{cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>
          <button className="btn icon" onClick={() => move(1)}><ChevronRight size={16} /></button>
          <button className="btn primary" onClick={() => openModal('meeting', { date: new Date(picked).setHours(10, 0, 0, 0) })}><Plus size={15} /> Meeting</button>
        </div>
      </div>

      <div className="grid-dash" style={{ gridTemplateColumns: '1fr 320px' }}>
        <div style={{ overflow: 'hidden' }}>
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div key={cursor.toISOString()} custom={dir} initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
              <div className="cal">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d} className="cal-dow">{d}</div>)}
                {days.map((d) => {
                  const ev = dayEvents(d)
                  const isPicked = sameDay(d, picked)
                  return (
                    <div key={d.toISOString()} className={'cal-cell' + (d.getMonth() !== cursor.getMonth() ? ' other' : '') + (sameDay(d, new Date()) ? ' today' : '')} style={isPicked ? { background: 'rgba(255,106,0,.07)', boxShadow: 'inset 0 0 0 1px rgba(255,106,0,.4)' } : null} onClick={() => setPicked(d)} onDoubleClick={() => openModal('meeting', { date: new Date(d).setHours(10, 0, 0, 0) })}>
                      <div className="cal-num">{d.getDate()}</div>
                      {ev.slice(0, 3).map((e) => <div key={e.id} className={'cal-ev ' + e.kind}>{e.kind === 'meeting' ? fmtTime(e.date) + ' ' : ''}{e.title}</div>)}
                      {ev.length > 3 && <div className="small dim">+{ev.length - 3} more</div>}
                    </div>
                  )
                })}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="card" style={{ alignSelf: 'start', position: 'sticky', top: 0 }}>
          <div className="card-head"><div><div className="h2">{fmtDate(picked, { weekday: 'long' })}</div><div className="small dim">{fmtDate(picked, { month: 'long', day: 'numeric', year: 'numeric' })}</div></div></div>
          <div style={{ padding: 10 }}>
            <AnimatePresence mode="popLayout">
              {pickedEvents.map((e, i) => {
                const lead = state.leads.find((l) => l.id === e.leadId)
                const L = LocIcon(e.location)
                return (
                  <motion.div key={e.id} layout initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0, transition: { delay: i * 0.05 } }} exit={{ opacity: 0 }} className="palette-item" style={{ alignItems: 'flex-start' }} onClick={() => lead && nav(`/leads/${lead.id}`)}>
                    <ActIcon type={e.kind} size={30} />
                    <div className="grow">
                      <div style={{ color: 'var(--text)', fontWeight: 600 }}>{e.title}</div>
                      <div className="small dim">{fmtTime(e.date)}{e.duration ? ` · ${e.duration}m` : ''}</div>
                      {e.location && <div className="small dim row" style={{ gap: 4, marginTop: 2 }}><L size={11} />{e.location}</div>}
                      {lead && <div className="small orange" style={{ marginTop: 2 }}>{lead.name}</div>}
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
            {pickedEvents.length === 0 && <div className="small dim" style={{ padding: 14, textAlign: 'center' }}>Nothing scheduled.<br />Double-click a day to add a meeting.</div>}
          </div>
        </div>
      </div>
    </Page>
  )
}
