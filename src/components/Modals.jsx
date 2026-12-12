import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mic, MicOff, Pause, Play, PhoneOff, Hash, Phone, Minimize2 } from 'lucide-react'
import { useStore, useUi, fillTemplate, fmtDur } from '../store/store'
import { Modal, Avatar, spring } from './ui'
import { useNavigate } from 'react-router-dom'

const toLocalInput = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16) }

function LeadSelect({ value, onChange }) {
  const { state } = useStore()
  return (
    <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Select a lead…</option>
      {[...state.leads].sort((a, b) => a.name.localeCompare(b.name)).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
    </select>
  )
}
function UserSelect({ value, onChange }) {
  const { state } = useStore()
  return <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>{state.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
}

function LeadModal({ close }) {
  const { state, add } = useStore()
  const { toast } = useUi()
  const nav = useNavigate()
  const [f, setF] = useState({ name: '', url: '', status: 'potential', ownerId: state.me, industry: '', address: '', contact: '', email: '', phone: '', title: '' })
  const s = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = () => {
    if (!f.name.trim()) return toast('Company name is required', 'error')
    const lead = add('leads', { name: f.name, url: f.url, status: f.status, ownerId: f.ownerId, industry: f.industry, address: f.address, description: '', source: 'Manual', employees: '1-10' })
    if (f.contact) add('contacts', { leadId: lead.id, name: f.contact, email: f.email, phone: f.phone, title: f.title })
    toast(`Lead “${f.name}” created`)
    close()
    nav(`/leads/${lead.id}`)
  }
  return (
    <Modal open title="New Lead" onClose={close} footer={<><button className="btn ghost" onClick={close}>Cancel</button><button className="btn primary" onClick={save}>Create Lead</button></>}>
      <div className="field"><label className="label">Company name *</label><input autoFocus className="input" value={f.name} onChange={s('name')} placeholder="Acme Inc." /></div>
      <div className="grid-2">
        <div className="field"><label className="label">Website</label><input className="input" value={f.url} onChange={s('url')} placeholder="acme.com" /></div>
        <div className="field"><label className="label">Industry</label><input className="input" value={f.industry} onChange={s('industry')} placeholder="SaaS" /></div>
        <div className="field"><label className="label">Status</label><select className="select" value={f.status} onChange={s('status')}>{state.leadStatuses.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></div>
        <div className="field"><label className="label">Owner</label><UserSelect value={f.ownerId} onChange={(v) => setF({ ...f, ownerId: v })} /></div>
      </div>
      <div className="field"><label className="label">Address</label><input className="input" value={f.address} onChange={s('address')} placeholder="City, Country" /></div>
      <div className="divider" />
      <div className="h3" style={{ marginBottom: 10 }}>Primary contact</div>
      <div className="grid-2">
        <div className="field"><label className="label">Name</label><input className="input" value={f.contact} onChange={s('contact')} /></div>
        <div className="field"><label className="label">Title</label><input className="input" value={f.title} onChange={s('title')} /></div>
        <div className="field"><label className="label">Email</label><input className="input" value={f.email} onChange={s('email')} /></div>
        <div className="field"><label className="label">Phone</label><input className="input" value={f.phone} onChange={s('phone')} /></div>
      </div>
    </Modal>
  )
}

function ContactModal({ close, leadId, contact }) {
  const { add, update } = useStore()
  const { toast } = useUi()
  const [f, setF] = useState(contact || { leadId: leadId || '', name: '', title: '', email: '', phone: '', linkedin: '' })
  const s = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = () => {
    if (!f.name.trim() || !f.leadId) return toast('Name and lead are required', 'error')
    contact ? update('contacts', contact.id, f) : add('contacts', f)
    toast(contact ? 'Contact updated' : 'Contact added')
    close()
  }
  return (
    <Modal open title={contact ? 'Edit Contact' : 'New Contact'} onClose={close} footer={<><button className="btn ghost" onClick={close}>Cancel</button><button className="btn primary" onClick={save}>Save</button></>}>
      <div className="field"><label className="label">Lead *</label><LeadSelect value={f.leadId} onChange={(v) => setF({ ...f, leadId: v })} /></div>
      <div className="grid-2">
        <div className="field"><label className="label">Name *</label><input autoFocus className="input" value={f.name} onChange={s('name')} /></div>
        <div className="field"><label className="label">Title</label><input className="input" value={f.title} onChange={s('title')} /></div>
        <div className="field"><label className="label">Email</label><input className="input" value={f.email} onChange={s('email')} /></div>
        <div className="field"><label className="label">Phone</label><input className="input" value={f.phone} onChange={s('phone')} /></div>
      </div>
      <div className="field"><label className="label">LinkedIn</label><input className="input" value={f.linkedin || ''} onChange={s('linkedin')} /></div>
    </Modal>
  )
}

function OppModal({ close, leadId, opp }) {
  const { state, add, update } = useStore()
  const { toast } = useUi()
  const [f, setF] = useState(opp ? { ...opp, closeDate: opp.closeDate.slice(0, 10) } : { leadId: leadId || '', value: 12000, period: 'annual', stage: 'discovery', ownerId: state.me, closeDate: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10), note: '', confidence: 10 })
  const s = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = () => {
    if (!f.leadId) return toast('Pick a lead', 'error')
    const contactId = state.contacts.find((c) => c.leadId === f.leadId)?.id
    const data = { ...f, value: Number(f.value) || 0, confidence: Number(f.confidence), closeDate: new Date(f.closeDate).toISOString(), contactId: f.contactId || contactId }
    opp ? update('opportunities', opp.id, data) : add('opportunities', data)
    toast(opp ? 'Opportunity updated' : 'Opportunity created')
    close()
  }
  return (
    <Modal open title={opp ? 'Edit Opportunity' : 'New Opportunity'} onClose={close} footer={<><button className="btn ghost" onClick={close}>Cancel</button><button className="btn primary" onClick={save}>Save</button></>}>
      <div className="field"><label className="label">Lead *</label><LeadSelect value={f.leadId} onChange={(v) => setF({ ...f, leadId: v })} /></div>
      <div className="grid-2">
        <div className="field"><label className="label">Value ($)</label><input type="number" className="input" value={f.value} onChange={s('value')} /></div>
        <div className="field"><label className="label">Period</label><select className="select" value={f.period} onChange={s('period')}><option value="one_time">One-time</option><option value="monthly">Monthly</option><option value="annual">Annual</option></select></div>
        <div className="field"><label className="label">Stage</label><select className="select" value={f.stage} onChange={(e) => { const st = state.oppStages.find((x) => x.id === e.target.value); setF({ ...f, stage: st.id, confidence: st.probability }) }}>{state.oppStages.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></div>
        <div className="field"><label className="label">Confidence: {f.confidence}%</label><input type="range" min="0" max="100" value={f.confidence} onChange={s('confidence')} style={{ width: '100%', accentColor: 'var(--orange)', marginTop: 8 }} /></div>
        <div className="field"><label className="label">Expected close</label><input type="date" className="input" value={f.closeDate} onChange={s('closeDate')} /></div>
        <div className="field"><label className="label">Owner</label><UserSelect value={f.ownerId} onChange={(v) => setF({ ...f, ownerId: v })} /></div>
      </div>
      <div className="field"><label className="label">Note</label><input className="input" value={f.note} onChange={s('note')} placeholder="e.g. Expansion to full team" /></div>
    </Modal>
  )
}

function TaskModal({ close, leadId, task }) {
  const { state, add, update } = useStore()
  const { toast } = useUi()
  const [f, setF] = useState(task ? { ...task, due: toLocalInput(task.due) } : { leadId: leadId || '', text: '', due: toLocalInput(Date.now() + 864e5), assigneeId: state.me, done: false })
  const save = () => {
    if (!f.text.trim()) return toast('Describe the task', 'error')
    const data = { ...f, due: new Date(f.due).toISOString() }
    task ? update('tasks', task.id, data) : add('tasks', data)
    toast(task ? 'Task updated' : 'Task created')
    close()
  }
  return (
    <Modal open title={task ? 'Edit Task' : 'New Task'} onClose={close} footer={<><button className="btn ghost" onClick={close}>Cancel</button><button className="btn primary" onClick={save}>Save Task</button></>}>
      <div className="field"><label className="label">Task *</label><input autoFocus className="input" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} placeholder="Follow up on proposal" /></div>
      <div className="field"><label className="label">Lead</label><LeadSelect value={f.leadId} onChange={(v) => setF({ ...f, leadId: v })} /></div>
      <div className="grid-2">
        <div className="field"><label className="label">Due</label><input type="datetime-local" className="input" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></div>
        <div className="field"><label className="label">Assignee</label><UserSelect value={f.assigneeId} onChange={(v) => setF({ ...f, assigneeId: v })} /></div>
      </div>
    </Modal>
  )
}

function MeetingModal({ close, leadId, date }) {
  const { state, add } = useStore()
  const { toast } = useUi()
  const [f, setF] = useState({ leadId: leadId || '', title: '', date: toLocalInput(date || Date.now() + 864e5), duration: 30, location: 'Google Meet' })
  const save = () => {
    if (!f.title.trim() || !f.leadId) return toast('Title and lead are required', 'error')
    add('activities', { type: 'meeting', leadId: f.leadId, contactId: state.contacts.find((c) => c.leadId === f.leadId)?.id, userId: state.me, title: f.title, date: new Date(f.date).toISOString(), duration: Number(f.duration), location: f.location, read: true })
    toast('Meeting scheduled')
    close()
  }
  return (
    <Modal open title="Schedule Meeting" onClose={close} footer={<><button className="btn ghost" onClick={close}>Cancel</button><button className="btn primary" onClick={save}>Schedule</button></>}>
      <div className="field"><label className="label">Title *</label><input autoFocus className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Product demo" /></div>
      <div className="field"><label className="label">Lead *</label><LeadSelect value={f.leadId} onChange={(v) => setF({ ...f, leadId: v })} /></div>
      <div className="grid-2">
        <div className="field"><label className="label">When</label><input type="datetime-local" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
        <div className="field"><label className="label">Duration</label><select className="select" value={f.duration} onChange={(e) => setF({ ...f, duration: e.target.value })}>{[15, 30, 45, 60, 90].map((d) => <option key={d} value={d}>{d} min</option>)}</select></div>
      </div>
      <div className="field"><label className="label">Location</label><select className="select" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })}>{['Google Meet', 'Zoom', 'Phone', 'Office'].map((d) => <option key={d}>{d}</option>)}</select></div>
    </Modal>
  )
}

export function EmailModal({ close, leadId, contactId, subject: s0 = '', replyTo }) {
  const { state, add } = useStore()
  const { toast } = useUi()
  const [lid, setLid] = useState(leadId || '')
  const contacts = state.contacts.filter((c) => c.leadId === lid)
  const [cid, setCid] = useState(contactId || '')
  const [subject, setSubject] = useState(s0)
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  useEffect(() => { if (!contactId && contacts[0]) setCid(contacts[0].id) }, [lid]) // eslint-disable-line
  const useTpl = (id) => {
    const t = state.templates.find((x) => x.id === id)
    if (!t) return
    const ctx = { lead: state.leads.find((l) => l.id === lid), contact: state.contacts.find((c) => c.id === cid), user: state.users.find((u) => u.id === state.me) }
    setSubject(fillTemplate(t.subject, ctx)); setBody(fillTemplate(t.body, ctx))
  }
  const send = () => {
    if (!lid || !cid) return toast('Choose a lead and contact', 'error')
    if (!subject.trim() || !body.trim()) return toast('Subject and body are required', 'error')
    setSending(true)
    setTimeout(() => {
      add('activities', { type: 'email', direction: 'outbound', leadId: lid, contactId: cid, userId: state.me, subject, body, date: new Date().toISOString(), read: true, opened: false })
      if (replyTo) replyTo()
      toast('Email sent ✉️')
      close()
    }, 700)
  }
  return (
    <Modal open wide title="Compose Email" onClose={close} footer={<><button className="btn ghost" onClick={close}>Discard</button><button className="btn primary" onClick={send} disabled={sending}>{sending ? <span style={{ width: 14, height: 14, border: '2px solid #000', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin .7s linear infinite' }} /> : null}{sending ? 'Sending…' : 'Send Email'}</button></>}>
      <div className="grid-2">
        <div className="field"><label className="label">Lead</label><LeadSelect value={lid} onChange={setLid} /></div>
        <div className="field"><label className="label">To</label><select className="select" value={cid} onChange={(e) => setCid(e.target.value)}><option value="">—</option>{contacts.map((c) => <option key={c.id} value={c.id}>{c.name} &lt;{c.email}&gt;</option>)}</select></div>
      </div>
      <div className="field"><label className="label">Template</label><select className="select" defaultValue="" onChange={(e) => useTpl(e.target.value)}><option value="">No template</option>{state.templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
      <div className="field"><label className="label">Subject</label><input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
      <div className="field"><label className="label">Message</label><textarea className="textarea" style={{ minHeight: 200 }} value={body} onChange={(e) => setBody(e.target.value)} /></div>
    </Modal>
  )
}

export function ModalHost() {
  const { modal, closeModal } = useUi()
  if (!modal) return null
  const P = { close: closeModal, ...modal.props }
  switch (modal.kind) {
    case 'lead': return <LeadModal {...P} />
    case 'contact': return <ContactModal {...P} />
    case 'opportunity': return <OppModal {...P} />
    case 'task': return <TaskModal {...P} />
    case 'meeting': return <MeetingModal {...P} />
    case 'email': return <EmailModal {...P} />
    default: return null
  }
}

// ---------- Dialer ----------
export function Dialer() {
  const { state, add } = useStore()
  const { call, setCall, toast } = useUi()
  const [phase, setPhase] = useState('ringing')
  const [secs, setSecs] = useState(0)
  const [muted, setMuted] = useState(false)
  const [hold, setHold] = useState(false)
  const [note, setNote] = useState('')
  const [min, setMin] = useState(false)

  useEffect(() => {
    if (!call) return
    setPhase('ringing'); setSecs(0); setNote(''); setMuted(false); setHold(false); setMin(false)
    const t = setTimeout(() => setPhase('live'), 2200)
    return () => clearTimeout(t)
  }, [call])
  useEffect(() => {
    if (phase !== 'live' || hold) return
    const t = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [phase, hold])

  const end = (outcome) => {
    add('activities', { type: 'call', direction: 'outbound', leadId: call.contact.leadId, contactId: call.contact.id, userId: state.me, duration: secs, outcome: outcome || (secs > 0 ? 'Connected' : 'No answer'), body: note, date: new Date().toISOString(), read: true })
    toast(`Call logged · ${fmtDur(secs)}`)
    setCall(null)
  }

  return (
    <AnimatePresence>
      {call && (
        <motion.div className="dialer" initial={{ opacity: 0, y: 40, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 40, scale: 0.9 }} transition={spring} layout>
          <div style={{ padding: 20, textAlign: 'center', position: 'relative' }}>
            <button className="btn ghost icon sm" style={{ position: 'absolute', right: 10, top: 10 }} onClick={() => setMin((m) => !m)}><Minimize2 size={14} /></button>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
              <div className={phase === 'ringing' ? 'pulse' : ''} style={{ borderRadius: '50%' }}><Avatar name={call.contact.name} size={min ? 40 : 64} /></div>
            </div>
            <div className="h2">{call.contact.name}</div>
            <div className="dim small">{call.contact.phone}</div>
            <motion.div key={phase} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} style={{ marginTop: 8, fontWeight: 700, color: phase === 'live' ? 'var(--orange)' : 'var(--text-2)', fontVariantNumeric: 'tabular-nums' }}>
              {phase === 'ringing' ? 'Calling…' : hold ? `On hold · ${fmtDur(secs)}` : fmtDur(secs)}
            </motion.div>
          </div>
          <AnimatePresence initial={false}>
            {!min && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 14, padding: '0 20px 16px' }}>
                  <button className={'dial-btn' + (muted ? ' on' : '')} onClick={() => setMuted(!muted)}>{muted ? <MicOff size={18} /> : <Mic size={18} />}</button>
                  <button className={'dial-btn' + (hold ? ' on' : '')} onClick={() => setHold(!hold)} disabled={phase !== 'live'}>{hold ? <Play size={18} /> : <Pause size={18} />}</button>
                  <button className="dial-btn"><Hash size={18} /></button>
                  <motion.button whileHover={{ scale: 1.08, rotate: 135 }} transition={spring} className="dial-btn end" onClick={() => end()}><PhoneOff size={18} /></motion.button>
                </div>
                <div style={{ padding: '0 16px 16px' }}>
                  <textarea className="textarea" style={{ minHeight: 70 }} placeholder="Call notes…" value={note} onChange={(e) => setNote(e.target.value)} />
                  <div className="row" style={{ marginTop: 8, gap: 6 }}>
                    <button className="btn sm grow" onClick={() => end('Left voicemail')}>Voicemail</button>
                    <button className="btn sm grow" onClick={() => end('Meeting booked')}>Booked</button>
                    <button className="btn sm grow" onClick={() => end('No answer')}>No answer</button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function useCall() {
  const { setCall, toast } = useUi()
  return (contact) => {
    if (!contact?.phone) return toast('This contact has no phone number', 'error')
    setCall({ contact, t: Date.now() })
  }
}
export { Phone }
