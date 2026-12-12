import { useMemo, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Phone, Mail, MessageSquare, StickyNote, CheckSquare, CalendarDays, Plus, Globe, MapPin, Trash2, Star, Pencil, DollarSign,
  ArrowLeft, Send, Workflow, Linkedin, ChevronDown, Eye, Clock, PhoneIncoming, PhoneOutgoing,
} from 'lucide-react'
import { useStore, useUi, money, annualized, timeAgo, fmtDate, fmtTime, fmtDur, fillTemplate } from '../store/store'
import { Page, StatusPill, StagePill, Avatar, UserAvatar, ActIcon, Check, Tabs, Empty, spring } from '../components/ui'
import { Dropdown } from '../components/Layout'
import { useCall } from '../components/Modals'

const COMPOSER = [
  { id: 'note', label: 'Note', icon: StickyNote },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'call', label: 'Log call', icon: Phone },
  { id: 'sms', label: 'SMS', icon: MessageSquare },
  { id: 'task', label: 'Task', icon: CheckSquare },
]

export default function LeadDetail() {
  const { id } = useParams()
  const { state, update, add, remove, removeLeads } = useStore()
  const { openModal, toast } = useUi()
  const nav = useNavigate()
  const startCall = useCall()
  const lead = state.leads.find((l) => l.id === id)
  const [menu, setMenu] = useState(null)
  const [filter, setFilter] = useState('all')
  const [editing, setEditing] = useState(false)

  const contacts = state.contacts.filter((c) => c.leadId === id)
  const opps = state.opportunities.filter((o) => o.leadId === id)
  const tasks = state.tasks.filter((t) => t.leadId === id).sort((a, b) => a.done - b.done || new Date(a.due) - new Date(b.due))
  const acts = useMemo(() => state.activities.filter((a) => a.leadId === id).sort((a, b) => new Date(b.date) - new Date(a.date)), [state.activities, id])
  const shown = filter === 'all' ? acts : acts.filter((a) => a.type === filter)
  const upcoming = acts.filter((a) => a.type === 'meeting' && new Date(a.date) > Date.now())

  if (!lead) return <Page><Empty icon={Globe} title="Lead not found" action={<Link to="/leads" className="btn">Back to leads</Link>} /></Page>

  const setStatus = (s) => {
    const from = state.leadStatuses.find((x) => x.id === lead.status)?.label
    const to = state.leadStatuses.find((x) => x.id === s)?.label
    update('leads', id, { status: s })
    add('activities', { type: 'status', leadId: id, userId: state.me, body: `Status changed from ${from} → ${to}`, date: new Date().toISOString(), read: true })
    toast(`Status set to ${to}`)
    setMenu(null)
  }
  const enroll = (seq) => {
    const c = contacts[0]
    if (!c) return toast('Add a contact first', 'error')
    if (seq.enrolled.includes(c.id)) return toast(`${c.name} is already in this sequence`, 'error')
    update('sequences', seq.id, { enrolled: [...seq.enrolled, c.id] })
    toast(`${c.name} enrolled in “${seq.name}”`)
    setMenu(null)
  }

  return (
    <Page>
      <div className="row between" style={{ marginBottom: 18 }}>
        <button className="btn ghost sm" onClick={() => nav(-1)}><ArrowLeft size={14} /> Back</button>
        <div className="row" style={{ gap: 6 }}>
          <div style={{ position: 'relative' }}>
            <button className="btn sm" onClick={() => setMenu(menu === 'seq' ? null : 'seq')}><Workflow size={14} /> Add to sequence</button>
            <Dropdown open={menu === 'seq'} onClose={() => setMenu(null)} width={240}>
              {state.sequences.map((s) => <div key={s.id} className="palette-item" onClick={() => enroll(s)}><Workflow size={14} />{s.name}</div>)}
            </Dropdown>
          </div>
          <button className="btn sm" onClick={() => openModal('meeting', { leadId: id })}><CalendarDays size={14} /> Meeting</button>
          <button className="btn sm danger" onClick={() => { removeLeads([id]); toast(`Deleted ${lead.name}`); nav('/leads') }}><Trash2 size={14} /></button>
        </div>
      </div>

      {/* header */}
      <motion.div className="card pad" style={{ marginBottom: 18, overflow: 'hidden' }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ position: 'absolute', right: -80, top: -80, width: 260, height: 260, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,106,0,.18), transparent 70%)' }} />
        <div className="row wrap" style={{ gap: 18, position: 'relative' }}>
          <motion.div initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={spring}><Avatar name={lead.name} size={60} /></motion.div>
          <div className="grow">
            <div className="row" style={{ gap: 10 }}>
              <div className="h1" style={{ fontSize: 26 }}>{lead.name}</div>
              <motion.button whileTap={{ scale: 0.6, rotate: 72 }} onClick={() => update('leads', id, { starred: !lead.starred })}>
                <Star size={18} fill={lead.starred ? 'var(--orange)' : 'none'} color={lead.starred ? 'var(--orange)' : '#555'} />
              </motion.button>
            </div>
            <div className="row wrap muted small" style={{ gap: 16, marginTop: 6 }}>
              {lead.url && <a href={`https://${lead.url}`} target="_blank" rel="noreferrer" className="row" style={{ gap: 5 }}><Globe size={13} />{lead.url}</a>}
              {lead.address && <span className="row" style={{ gap: 5 }}><MapPin size={13} />{lead.address}</span>}
              <span className="row" style={{ gap: 5 }}><Clock size={13} />Created {fmtDate(lead.createdAt, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
            </div>
          </div>
          <div style={{ position: 'relative' }}>
            <button className="btn" onClick={() => setMenu(menu === 'status' ? null : 'status')}><StatusPill status={lead.status} /><ChevronDown size={14} /></button>
            <Dropdown open={menu === 'status'} onClose={() => setMenu(null)} width={200}>
              {state.leadStatuses.map((s) => <div key={s.id} className="palette-item" onClick={() => setStatus(s.id)}><span style={{ width: 8, height: 8, borderRadius: 4, background: s.color }} />{s.label}</div>)}
            </Dropdown>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="small dim">Open value</div>
            <div style={{ fontWeight: 800, fontSize: 22 }} className="orange">{money(opps.filter((o) => o.stage !== 'lost').reduce((s, o) => s + annualized(o), 0))}</div>
          </div>
        </div>
      </motion.div>

      <div className="lead-layout">
        {/* LEFT */}
        <motion.div className="card" initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 }}>
          <div className="side-section">
            <div className="row between" style={{ marginBottom: 12 }}>
              <div className="h3">About</div>
              <button className="btn ghost sm icon" onClick={() => setEditing((e) => !e)}><Pencil size={13} /></button>
            </div>
            <AnimatePresence mode="wait">
              {editing ? (
                <motion.div key="edit" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <EditLead lead={lead} onDone={(patch) => { update('leads', id, patch); setEditing(false); toast('Lead updated') }} />
                </motion.div>
              ) : (
                <motion.dl key="view" className="kv" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <dt>Owner</dt><dd className="row" style={{ gap: 6 }}><UserAvatar id={lead.ownerId} size={20} />{state.users.find((u) => u.id === lead.ownerId)?.name}</dd>
                  <dt>Industry</dt><dd>{lead.industry || '—'}</dd>
                  <dt>Employees</dt><dd>{lead.employees || '—'}</dd>
                  <dt>Source</dt><dd>{lead.source || '—'}</dd>
                  <dt>Description</dt><dd className="muted">{lead.description || '—'}</dd>
                </motion.dl>
              )}
            </AnimatePresence>
          </div>

          <div className="side-section">
            <div className="row between" style={{ marginBottom: 10 }}>
              <div className="h3">Contacts <span className="dim">({contacts.length})</span></div>
              <button className="btn ghost sm icon" onClick={() => openModal('contact', { leadId: id })}><Plus size={14} /></button>
            </div>
            {contacts.map((c) => (
              <motion.div key={c.id} layout className="t-content" style={{ marginBottom: 8, padding: 12 }}>
                <div className="row">
                  <Avatar name={c.name} size={32} />
                  <div className="grow">
                    <div style={{ fontWeight: 600 }}>{c.name}</div>
                    <div className="small dim">{c.title}</div>
                  </div>
                  <button className="btn ghost sm icon" onClick={() => openModal('contact', { contact: c })}><Pencil size={12} /></button>
                </div>
                <div className="small muted col" style={{ gap: 4, marginTop: 10 }}>
                  {c.email && <span className="row ellipsis" style={{ gap: 6 }}><Mail size={12} />{c.email}</span>}
                  {c.phone && <span className="row" style={{ gap: 6 }}><Phone size={12} />{c.phone}</span>}
                  {c.linkedin && <span className="row ellipsis" style={{ gap: 6 }}><Linkedin size={12} />{c.linkedin}</span>}
                </div>
                <div className="row" style={{ gap: 6, marginTop: 10 }}>
                  <button className="btn sm grow" onClick={() => startCall(c)}><Phone size={12} /> Call</button>
                  <button className="btn sm grow" onClick={() => openModal('email', { leadId: id, contactId: c.id })}><Mail size={12} /> Email</button>
                </div>
              </motion.div>
            ))}
            {contacts.length === 0 && <div className="small dim">No contacts yet.</div>}
          </div>

          <div className="side-section">
            <div className="row between" style={{ marginBottom: 10 }}>
              <div className="h3">Opportunities</div>
              <button className="btn ghost sm icon" onClick={() => openModal('opportunity', { leadId: id })}><Plus size={14} /></button>
            </div>
            {opps.map((o) => (
              <motion.div key={o.id} layout className="t-content" style={{ marginBottom: 8, padding: 12, cursor: 'pointer' }} whileHover={{ y: -2 }} onClick={() => openModal('opportunity', { opp: o })}>
                <div className="row between">
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{money(o.value)}<span className="small dim" style={{ fontWeight: 500 }}> {o.period === 'monthly' ? '/mo' : o.period === 'annual' ? '/yr' : ''}</span></div>
                  <StagePill stage={o.stage} />
                </div>
                <div className="small dim" style={{ marginTop: 6 }}>{o.note} · {o.confidence}% · close {fmtDate(o.closeDate)}</div>
                <div className="progress" style={{ marginTop: 8 }}><motion.div initial={{ width: 0 }} animate={{ width: o.confidence + '%' }} transition={{ duration: 0.9 }} /></div>
              </motion.div>
            ))}
            {opps.length === 0 && <div className="small dim">No opportunities.</div>}
          </div>

          <div className="side-section">
            <div className="row between" style={{ marginBottom: 10 }}>
              <div className="h3">Tasks</div>
              <button className="btn ghost sm icon" onClick={() => openModal('task', { leadId: id })}><Plus size={14} /></button>
            </div>
            <AnimatePresence initial={false}>
              {tasks.map((t) => (
                <motion.div key={t.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="row" style={{ padding: '6px 0', opacity: t.done ? 0.45 : 1 }}>
                  <Check on={t.done} onChange={(v) => { update('tasks', t.id, { done: v }); v && toast('Task completed ✓') }} />
                  <div className="grow">
                    <div style={{ textDecoration: t.done ? 'line-through' : 'none' }}>{t.text}</div>
                    <div className="small dim">{fmtDate(t.due)} · {fmtTime(t.due)}</div>
                  </div>
                  <button className="btn ghost sm icon" onClick={() => remove('tasks', t.id)}><Trash2 size={12} /></button>
                </motion.div>
              ))}
            </AnimatePresence>
            {tasks.length === 0 && <div className="small dim">No tasks.</div>}
          </div>
        </motion.div>

        {/* RIGHT */}
        <motion.div className="col" style={{ gap: 18 }} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.12 }}>
          {upcoming.length > 0 && (
            <div className="card pad row" style={{ padding: 14, borderColor: 'rgba(255,106,0,.35)', background: 'linear-gradient(90deg, rgba(255,106,0,.1), transparent)' }}>
              <ActIcon type="meeting" />
              <div className="grow"><b>{upcoming[0].title}</b><div className="small muted">{fmtDate(upcoming[0].date, { weekday: 'long', month: 'short', day: 'numeric' })} at {fmtTime(upcoming[0].date)} · {upcoming[0].location}</div></div>
              <span className="tag orange">{timeAgo(upcoming[0].date)}</span>
            </div>
          )}
          <Composer lead={lead} contacts={contacts} />
          <div className="row between">
            <Tabs value={filter} onChange={setFilter} tabs={[{ value: 'all', label: 'All' }, { value: 'email', label: 'Emails' }, { value: 'call', label: 'Calls' }, { value: 'note', label: 'Notes' }, { value: 'sms', label: 'SMS' }, { value: 'meeting', label: 'Meetings' }]} />
            <span className="small dim">{shown.length} activities</span>
          </div>
          <div className="timeline">
            <AnimatePresence initial={false}>
              {shown.map((a, i) => <TimelineItem key={a.id} a={a} i={i} contacts={contacts} />)}
            </AnimatePresence>
            {shown.length === 0 && <Empty icon={StickyNote} title="No activity yet" sub="Log a note, email, or call above." />}
          </div>
        </motion.div>
      </div>
    </Page>
  )
}

function EditLead({ lead, onDone }) {
  const { state } = useStore()
  const [f, setF] = useState({ name: lead.name, url: lead.url, industry: lead.industry, employees: lead.employees, source: lead.source, description: lead.description, address: lead.address, ownerId: lead.ownerId })
  const s = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <div>
      {[['name', 'Name'], ['url', 'Website'], ['industry', 'Industry'], ['address', 'Address'], ['employees', 'Employees'], ['source', 'Source']].map(([k, l]) => (
        <div className="field" key={k} style={{ marginBottom: 8 }}><label className="label">{l}</label><input className="input" value={f[k] || ''} onChange={s(k)} /></div>
      ))}
      <div className="field" style={{ marginBottom: 8 }}><label className="label">Owner</label><select className="select" value={f.ownerId} onChange={s('ownerId')}>{state.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
      <div className="field"><label className="label">Description</label><textarea className="textarea" value={f.description || ''} onChange={s('description')} /></div>
      <button className="btn primary sm" onClick={() => onDone(f)}>Save changes</button>
    </div>
  )
}

function Composer({ lead, contacts }) {
  const { state, add } = useStore()
  const { toast } = useUi()
  const [tab, setTab] = useState('note')
  const [text, setText] = useState('')
  const [subject, setSubject] = useState('')
  const [cid, setCid] = useState(contacts[0]?.id || '')
  const [outcome, setOutcome] = useState('Connected')
  const [dur, setDur] = useState(5)
  const [due, setDue] = useState(new Date(Date.now() + 864e5).toISOString().slice(0, 10))
  const me = state.users.find((u) => u.id === state.me)

  const submit = () => {
    if (!text.trim() && tab !== 'call') return toast('Write something first', 'error')
    const base = { leadId: lead.id, contactId: cid, userId: state.me, date: new Date().toISOString(), read: true }
    if (tab === 'note') add('activities', { ...base, type: 'note', body: text })
    if (tab === 'email') {
      if (!subject.trim()) return toast('Add a subject', 'error')
      add('activities', { ...base, type: 'email', direction: 'outbound', subject, body: text, opened: false })
    }
    if (tab === 'call') add('activities', { ...base, type: 'call', direction: 'outbound', outcome, duration: outcome === 'Connected' || outcome === 'Meeting booked' ? dur * 60 : 0, body: text })
    if (tab === 'sms') add('activities', { ...base, type: 'sms', direction: 'outbound', body: text })
    if (tab === 'task') add('tasks', { leadId: lead.id, text, due: new Date(due + 'T10:00').toISOString(), assigneeId: state.me, done: false })
    toast({ note: 'Note added', email: 'Email sent ✉️', call: 'Call logged', sms: 'SMS sent', task: 'Task created' }[tab])
    setText(''); setSubject('')
  }
  const useTpl = (tid) => {
    const t = state.templates.find((x) => x.id === tid)
    if (!t) return
    const ctx = { lead, contact: contacts.find((c) => c.id === cid), user: me }
    setSubject(fillTemplate(t.subject, ctx)); setText(fillTemplate(t.body, ctx))
  }

  return (
    <div className="card composer">
      <div className="composer-tabs">
        {COMPOSER.map((c) => (
          <button key={c.id} className={'composer-tab' + (tab === c.id ? ' active' : '')} onClick={() => setTab(c.id)}>
            <c.icon size={14} />{c.label}
            {tab === c.id && <motion.div layoutId="composer-ul" className="underline" transition={spring} />}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }} style={{ padding: 14 }}>
          {['email', 'call', 'sms'].includes(tab) && (
            <div className="row" style={{ marginBottom: 10 }}>
              <select className="select" value={cid} onChange={(e) => setCid(e.target.value)} style={{ maxWidth: 280 }}>
                {contacts.map((c) => <option key={c.id} value={c.id}>{c.name} · {tab === 'email' ? c.email : c.phone}</option>)}
              </select>
              {tab === 'email' && (
                <select className="select" defaultValue="" onChange={(e) => useTpl(e.target.value)} style={{ maxWidth: 200 }}>
                  <option value="">Use template…</option>
                  {state.templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              )}
              {tab === 'call' && (
                <>
                  <select className="select" value={outcome} onChange={(e) => setOutcome(e.target.value)} style={{ maxWidth: 170 }}>{['Connected', 'Left voicemail', 'No answer', 'Meeting booked', 'Wrong number'].map((o) => <option key={o}>{o}</option>)}</select>
                  <input type="number" className="input" value={dur} min={0} onChange={(e) => setDur(Number(e.target.value))} style={{ width: 80 }} /><span className="small dim">min</span>
                </>
              )}
            </div>
          )}
          {tab === 'email' && <input className="input" placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} style={{ marginBottom: 10 }} />}
          {tab === 'task' ? (
            <div className="row">
              <input className="input grow" placeholder="What needs to be done?" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
              <input type="date" className="input" style={{ width: 160 }} value={due} onChange={(e) => setDue(e.target.value)} />
            </div>
          ) : (
            <textarea className="textarea" placeholder={{ note: 'Add a note about this lead…', email: 'Write your email…', call: 'Call notes (optional)…', sms: 'Text message…' }[tab]} value={text} onChange={(e) => setText(e.target.value)} style={{ minHeight: tab === 'email' ? 140 : 80 }} onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && submit()} />
          )}
          <div className="row between" style={{ marginTop: 10 }}>
            <span className="small dim">{tab === 'sms' ? `${text.length}/160` : <><span className="kbd">Ctrl</span> + <span className="kbd">Enter</span> to submit</>}</span>
            <motion.button className="btn primary" whileTap={{ scale: 0.94 }} onClick={submit}>
              <Send size={14} /> {{ note: 'Save note', email: 'Send email', call: 'Log call', sms: 'Send SMS', task: 'Add task' }[tab]}
            </motion.button>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function TimelineItem({ a, i, contacts }) {
  const { state, remove } = useStore()
  const [open, setOpen] = useState(a.type !== 'email')
  const contact = contacts.find((c) => c.id === a.contactId)
  const user = state.users.find((u) => u.id === a.userId)
  const title = {
    email: <>{a.direction === 'inbound' ? <><b>{contact?.name}</b> emailed</> : <><b>{user?.name}</b> emailed {contact?.name}</>}</>,
    call: <><b>{user?.name}</b> {a.direction === 'inbound' ? 'received a call from' : 'called'} {contact?.name} · <span className="orange">{a.outcome}</span></>,
    note: <><b>{user?.name}</b> added a note</>,
    sms: <>{a.direction === 'inbound' ? <><b>{contact?.name}</b> texted</> : <><b>{user?.name}</b> texted {contact?.name}</>}</>,
    meeting: <><b>{a.title}</b></>,
    status: <><b>{user?.name}</b> {a.body}</>,
  }[a.type]
  return (
    <motion.div className="t-item" layout initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: Math.min(i * 0.03, 0.3) } }} exit={{ opacity: 0, x: 20 }}>
      <ActIcon type={a.type} />
      <div className="t-content">
        <div className="row between" style={{ cursor: a.type === 'email' ? 'pointer' : 'default' }} onClick={() => a.type === 'email' && setOpen(!open)}>
          <div className="grow" style={{ fontSize: 13 }}>
            {title}
            {a.type === 'call' && (a.direction === 'inbound' ? <PhoneIncoming size={12} style={{ marginLeft: 6 }} /> : <PhoneOutgoing size={12} style={{ marginLeft: 6 }} />)}
          </div>
          <div className="row small dim" style={{ gap: 8 }}>
            {a.type === 'email' && a.direction === 'outbound' && a.opened && <span className="tag orange row" style={{ gap: 4 }}><Eye size={10} />Opened</span>}
            {a.type === 'call' && a.duration > 0 && <span className="tag">{fmtDur(a.duration)}</span>}
            {a.type === 'meeting' && <span className="tag">{a.duration}m · {a.location}</span>}
            <span title={new Date(a.date).toLocaleString()}>{timeAgo(a.date)}</span>
            {a.type === 'note' && <button className="btn ghost sm icon" onClick={() => remove('activities', a.id)}><Trash2 size={12} /></button>}
          </div>
        </div>
        {a.type === 'email' && <div style={{ fontWeight: 600, marginTop: 6 }}>{a.subject}</div>}
        {a.type === 'meeting' && <div className="small muted" style={{ marginTop: 4 }}>{fmtDate(a.date, { weekday: 'short', month: 'short', day: 'numeric' })} at {fmtTime(a.date)}</div>}
        <AnimatePresence initial={false}>
          {open && a.body && a.type !== 'status' && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
              <div className="t-body">{a.body}</div>
            </motion.div>
          )}
        </AnimatePresence>
        {a.type === 'email' && !open && <div className="small dim ellipsis" style={{ marginTop: 4 }}>{a.body?.split('\n').find((l) => l.trim() && !l.startsWith('Hi') && !l.startsWith('Hey'))}</div>}
      </div>
    </motion.div>
  )
}
