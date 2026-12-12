import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useStore, useUi, useCrm, useReadOnly } from '../store/store'
import { day, ymd, parseDay, fmtDate, fmtTime, relDay, pct, uid, validEmail, CALL_TYPES, CALL_STATUSES, PAST_CALLS_MAX } from '../store/model'
import { Page, PageHead, Person, CallBadge, Empty } from '../components/ui'

export default function Calendar() {
  const { db, mutate } = useStore()
  const { openModal, toast } = useUi()
  const { contactName, contactOf, contactOptions } = useCrm()
  const readOnly = useReadOnly('calendar')
  const nav = useNavigate()
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [dir, setDir] = useState(0)
  const [sel, setSel] = useState(day())

  const callForm = (existing, date) => {
    if (!db.contacts.length) return toast('Add a lead first.', 'error')
    openModal({
      title: existing ? 'Edit call' : 'Schedule a call', readOnly, key: existing?.id || 'new-call' + date,
      values: existing || { date },
      fields: [
        { name: 'contactId', label: 'With', type: 'select', options: contactOptions(), default: db.contacts[0]?.id, full: true },
        { name: 'type', label: 'Call type', type: 'select', options: CALL_TYPES.map((s) => [s, s]), default: CALL_TYPES[0] },
        { name: 'status', label: 'Status', type: 'select', options: CALL_STATUSES.map((s) => [s, s]), default: 'Scheduled' },
        { name: 'date', label: 'Date', type: 'date', default: day() },
        { name: 'time', label: 'Time', type: 'time', default: '10:00' },
        { name: 'duration', label: 'Length (minutes)', type: 'number', default: 30 },
        // Calendar guests besides the host: the lead and/or one more person.
        { name: 'inviteLead', label: 'Invite the lead', type: 'select', options: [['Yes', 'Yes'], ['No', 'No']], default: 'Yes' },
        { name: 'guestEmail', label: 'Extra guest email (optional)', type: 'email', full: true },
        { name: 'notes', label: 'Notes / outcome', type: 'textarea', full: true },
      ],
      onSave: (data) => {
        data.guestEmail = data.guestEmail.toLowerCase()
        if (data.guestEmail && !validEmail(data.guestEmail)) { toast(`"${data.guestEmail}" isn't a valid email.`, 'error'); return false }
        const who = contactName(data.contactId)
        if (existing) mutate((d) => { Object.assign(d.calls.find((c) => c.id === existing.id), data) }, existing.status !== data.status ? `${data.type} with ${who}: ${data.status.toLowerCase()}` : null)
        else mutate((d) => { d.calls.push({ id: uid(), ...data }) }, `${data.type} booked with ${who}`)
        setSel(data.date)
        const dd = parseDay(data.date); setMonth(new Date(dd.getFullYear(), dd.getMonth(), 1))
      },
      onDelete: existing && (() => mutate((d) => { d.calls = d.calls.filter((c) => c.id !== existing.id) })),
    })
  }

  const y = month.getFullYear(), m = month.getMonth()
  const offset = (new Date(y, m, 1).getDay() + 6) % 7 // weeks start Monday
  const cells = Math.ceil((offset + new Date(y, m + 1, 0).getDate()) / 7) * 7
  const move = (n) => { setDir(n); setMonth(new Date(y, m + n, 1)) }

  const dayCalls = db.calls.filter((c) => c.date === sel).sort((a, b) => a.time.localeCompare(b.time))
  const dayTasks = db.tasks.filter((t) => t.due === sel)
  const upcoming = db.calls.filter((c) => c.status === 'Scheduled' && c.date >= day()).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const past = db.calls.filter((c) => c.date < day() || c.status !== 'Scheduled').sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
  const done = db.calls.filter((c) => c.status === 'Completed').length, noshow = db.calls.filter((c) => c.status === 'No-show').length

  const CallTable = ({ rows, empty }) => (
    <div className="table-wrap"><table className="table">
      <thead><tr><th>With</th><th>Type</th><th>When</th><th>Length</th><th>Status</th></tr></thead>
      <tbody>
        {rows.map((c, i) => (
          <motion.tr key={c.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i * 0.03, 0.3) } }} onClick={() => callForm(c)}>
            <td><Person name={contactName(c.contactId)} meta={contactOf(c.contactId)?.company} size={28} /></td>
            <td>{c.type}</td><td>{relDay(c.date)} · {fmtTime(c.time)}</td><td>{c.duration} min</td><td><CallBadge status={c.status} /></td>
          </motion.tr>
        ))}
      </tbody>
    </table>{!rows.length && <Empty title={empty} />}</div>
  )

  return (
    <Page>
      <PageHead eyebrow={`Calls & Calendar · ${upcoming.length} upcoming · ${pct(done / Math.max(1, done + noshow))} show-up rate`} title="Every call," glow="on time">
        {!readOnly && <button className="btn primary" onClick={() => callForm(null, sel)}><Plus size={15} /> Schedule call</button>}
      </PageHead>

      <div className="cal-layout">
        <div className="card pad">
          <div className="row" style={{ marginBottom: 14 }}>
            <div className="h2 grow">{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>
            <button className="btn sm" onClick={() => { const d = new Date(); setDir(0); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); setSel(day()) }}>Today</button>
            <button className="btn sm icon" onClick={() => move(-1)} aria-label="Previous month"><ChevronLeft size={15} /></button>
            <button className="btn sm icon" onClick={() => move(1)} aria-label="Next month"><ChevronRight size={15} /></button>
          </div>
          <div style={{ overflow: 'hidden' }}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={ymd(month)} initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
                <div className="cal">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="cal-dow">{d}</div>)}
                  {Array.from({ length: cells }, (_, i) => {
                    const d = new Date(y, m, 1 - offset + i), date = ymd(d)
                    const calls = db.calls.filter((c) => c.date === date && c.status !== 'Cancelled').sort((a, b) => a.time.localeCompare(b.time))
                    const tasks = db.tasks.filter((t) => t.due === date && !t.done)
                    return (
                      <button key={date} className={'cal-cell' + (d.getMonth() !== m ? ' other' : '') + (date === day() ? ' today' : '') + (date === sel ? ' sel' : '')} onClick={() => setSel(date)} onDoubleClick={() => !readOnly && callForm(null, date)} aria-label={`${fmtDate(date, { weekday: 'long', month: 'long', day: 'numeric' })}: ${calls.length} calls, ${tasks.length} tasks`}>
                        <span className="cal-num">{d.getDate()}</span>
                        {calls.slice(0, 2).map((c) => <span key={c.id} className={'cal-ev meeting' + (c.status === 'Scheduled' ? '' : ' past')}>{fmtTime(c.time).replace(':00', '')} {contactName(c.contactId).split(' ')[0]}</span>)}
                        {calls.length > 2 && <span className="small dim">+{calls.length - 2} more</span>}
                        {tasks.length > 0 && <span className="cal-ev task">{tasks.length} task{tasks.length > 1 ? 's' : ''}</span>}
                      </button>
                    )
                  })}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <div className="card" style={{ alignSelf: 'start' }}>
          <div className="card-head"><div className="h2">{fmtDate(sel, { weekday: 'long', month: 'long', day: 'numeric' })}</div></div>
          <div style={{ padding: 8 }}>
            <AnimatePresence mode="popLayout">
              {dayCalls.map((c, i) => (
                <motion.button key={c.id} layout className="day-item" initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0, transition: { delay: i * 0.04 } }} exit={{ opacity: 0 }} onClick={() => callForm(c)}>
                  <span className="day-time">{fmtTime(c.time)}</span>
                  <span className="grow" style={{ minWidth: 0 }}><span className="ellipsis" style={{ display: 'block', fontWeight: 600 }}>{contactName(c.contactId)}</span><span className="small dim">{c.type} · {c.duration} min</span></span>
                  <CallBadge status={c.status} />
                </motion.button>
              ))}
              {dayTasks.map((t) => (
                <motion.button key={t.id} layout className="day-item" initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} onClick={() => nav('/tasks')}>
                  <span className="day-time">Task</span>
                  <span className="grow" style={{ minWidth: 0 }}><span className="ellipsis" style={{ display: 'block', fontWeight: 600, textDecoration: t.done ? 'line-through' : 'none' }}>{t.title}</span><span className="small dim">{contactName(t.contactId)}</span></span>
                </motion.button>
              ))}
            </AnimatePresence>
            {!dayCalls.length && !dayTasks.length && <div className="small dim" style={{ padding: 24, textAlign: 'center' }}>Nothing on this day.</div>}
            {!readOnly && <button className="btn ghost sm" style={{ width: '100%', marginTop: 6 }} onClick={() => callForm(null, sel)}><Plus size={13} /> Call on this day</button>}
          </div>
        </div>
      </div>

      <div className="grid-2col" style={{ marginTop: 18 }}>
        <div className="card"><div className="card-head"><div className="h2">Upcoming calls</div></div><CallTable rows={upcoming} empty="No calls booked yet." /></div>
        <div className="card"><div className="card-head"><div className="h2">Call history</div></div><CallTable rows={past.slice(0, PAST_CALLS_MAX)} empty="No call history yet." /></div>
      </div>
    </Page>
  )
}
