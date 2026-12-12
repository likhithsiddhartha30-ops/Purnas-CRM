import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence, Reorder } from 'framer-motion'
import { Plus, Workflow, Mail, Phone, MessageSquare, CheckSquare, Trash2, GripVertical, ArrowLeft, Users, Send, Eye, Reply, CalendarCheck, Clock, UserPlus, X } from 'lucide-react'
import { useStore, useUi, timeAgo } from '../store/store'
import { Page, Toggle, Avatar, Modal, Check, Spotlight, AnimatedNumber, Empty } from '../components/ui'
import { uid } from '../store/seed'

const STEP = {
  email: { icon: Mail, label: 'Auto email', cls: 'chip-email' },
  call: { icon: Phone, label: 'Call', cls: 'chip-call' },
  sms: { icon: MessageSquare, label: 'SMS', cls: 'chip-sms' },
  task: { icon: CheckSquare, label: 'Task', cls: 'chip-task' },
}

export default function Sequences() {
  const { id } = useParams()
  return id ? <SequenceDetail id={id} /> : <SequenceList />
}

function SequenceList() {
  const { state, add, update } = useStore()
  const { toast } = useUi()
  const nav = useNavigate()
  const create = () => {
    const s = add('sequences', { name: 'Untitled sequence', active: false, steps: [{ id: uid(), type: 'email', delay: 0, templateId: state.templates[0]?.id }], enrolled: [], stats: { sent: 0, opened: 0, replied: 0, booked: 0 } })
    toast('Sequence created')
    nav(`/sequences/${s.id}`)
  }
  return (
    <Page>
      <div className="page-head">
        <div><div className="h1">Sequences</div><p>Automated multi-step outreach: emails, calls, SMS and tasks.</p></div>
        <button className="btn primary" onClick={create}><Plus size={15} /> New Sequence</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 16 }}>
        {state.sequences.map((s, i) => {
          const rate = (n) => (s.stats.sent ? ((n / s.stats.sent) * 100).toFixed(0) : 0)
          return (
            <motion.div key={s.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.06 } }}>
              <Spotlight className="pad hover-lift" style={{ cursor: 'pointer' }} onClick={() => nav(`/sequences/${s.id}`)}>
                <div className="row between" style={{ position: 'relative' }}>
                  <div className="row"><div className="icon-chip chip-meeting"><Workflow size={16} /></div><div><div className="h3">{s.name}</div><div className="small dim">{s.steps.length} steps · {s.enrolled.length} enrolled</div></div></div>
                  <div onClick={(e) => e.stopPropagation()}><Toggle on={s.active} onChange={(v) => { update('sequences', s.id, { active: v }); toast(v ? 'Sequence activated' : 'Sequence paused') }} /></div>
                </div>
                <div className="row" style={{ gap: 6, marginTop: 16, position: 'relative' }}>
                  {s.steps.map((st, j) => { const S = STEP[st.type]; return <div key={st.id} className="row" style={{ gap: 6 }}><div className={'icon-chip ' + S.cls} style={{ width: 26, height: 26 }}><S.icon size={12} /></div>{j < s.steps.length - 1 && <div style={{ width: 12, height: 1, background: 'var(--line-2)' }} />}</div> })}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, marginTop: 18, position: 'relative' }}>
                  {[['Sent', s.stats.sent, ''], ['Opened', rate(s.stats.opened), '%'], ['Replied', rate(s.stats.replied), '%'], ['Booked', s.stats.booked, '']].map(([l, v, u]) => (
                    <div key={l}><div className="small dim">{l}</div><div style={{ fontWeight: 800, fontSize: 18 }}>{v}{u}</div></div>
                  ))}
                </div>
                <div className="row small" style={{ marginTop: 14, position: 'relative' }}>
                  <span className={'pill'} style={s.active ? { borderColor: 'rgba(61,220,132,.4)' } : null}><span className="dot" style={{ background: s.active ? 'var(--green)' : '#666' }} />{s.active ? 'Active' : 'Paused'}</span>
                  <span className="dim">Created {timeAgo(s.createdAt)}</span>
                </div>
              </Spotlight>
            </motion.div>
          )
        })}
      </div>
    </Page>
  )
}

function SequenceDetail({ id }) {
  const { state, update, remove } = useStore()
  const { toast } = useUi()
  const nav = useNavigate()
  const s = state.sequences.find((x) => x.id === id)
  const [enrollOpen, setEnrollOpen] = useState(false)
  const [pick, setPick] = useState([])
  if (!s) return <Page><Empty icon={Workflow} title="Sequence not found" action={<Link className="btn" to="/sequences">Back</Link>} /></Page>

  const setSteps = (steps) => update('sequences', id, { steps })
  const addStep = (type) => setSteps([...s.steps, { id: uid(), type, delay: 2, templateId: type === 'email' ? state.templates[0]?.id : undefined, note: '' }])
  const patchStep = (sid, p) => setSteps(s.steps.map((x) => (x.id === sid ? { ...x, ...p } : x)))
  const enrolled = state.contacts.filter((c) => s.enrolled.includes(c.id))
  let day = 0
  const funnel = [['Sent', s.stats.sent, Send], ['Opened', s.stats.opened, Eye], ['Replied', s.stats.replied, Reply], ['Booked', s.stats.booked, CalendarCheck]]

  return (
    <Page>
      <div className="row between" style={{ marginBottom: 18 }}>
        <button className="btn ghost sm" onClick={() => nav('/sequences')}><ArrowLeft size={14} /> Sequences</button>
        <div className="row">
          <span className="small muted">{s.active ? 'Active' : 'Paused'}</span>
          <Toggle on={s.active} onChange={(v) => { update('sequences', id, { active: v }); toast(v ? 'Sequence activated' : 'Sequence paused') }} />
          <button className="btn sm danger" onClick={() => { remove('sequences', id); toast('Sequence deleted'); nav('/sequences') }}><Trash2 size={13} /></button>
        </div>
      </div>
      <input className="h1" value={s.name} onChange={(e) => update('sequences', id, { name: e.target.value })} style={{ background: 'none', border: 'none', outline: 'none', width: '100%', marginBottom: 20 }} />

      <div className="kpis" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
        {funnel.map(([l, v, I], i) => (
          <motion.div key={l} className="card kpi" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.06 } }}>
            <div className="kpi-label"><div className="kpi-icon"><I size={14} /></div>{l}</div>
            <div className="kpi-value"><AnimatedNumber value={v} /></div>
            <div className="progress" style={{ marginTop: 10 }}><motion.div initial={{ width: 0 }} animate={{ width: (s.stats.sent ? (v / s.stats.sent) * 100 : 0) + '%' }} transition={{ duration: 1, delay: 0.2 + i * 0.1 }} /></div>
          </motion.div>
        ))}
      </div>

      <div className="grid-dash">
        <div className="card">
          <div className="card-head"><div className="h2">Steps</div><span className="small dim">Drag to reorder</span></div>
          <div className="card-body">
            <Reorder.Group axis="y" values={s.steps} onReorder={setSteps} style={{ listStyle: 'none' }}>
              {s.steps.map((st, i) => {
                day += Number(st.delay) || 0
                const S = STEP[st.type]
                return (
                  <Reorder.Item key={st.id} value={st} className="step" style={{ marginBottom: 4 }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} whileDrag={{ scale: 1.02, boxShadow: '0 20px 40px rgba(0,0,0,.6)' }}>
                    <div className="step-rail">
                      <div className={'icon-chip ' + S.cls}><S.icon size={15} /></div>
                      {i < s.steps.length - 1 && <div className="line" />}
                    </div>
                    <div className="t-content" style={{ marginBottom: 12 }}>
                      <div className="row between">
                        <div className="row" style={{ gap: 8 }}>
                          <GripVertical size={14} className="dim" style={{ cursor: 'grab' }} />
                          <b>Step {i + 1} · {S.label}</b>
                          <span className="tag orange">Day {day}</span>
                        </div>
                        <button className="btn ghost sm icon" onClick={() => setSteps(s.steps.filter((x) => x.id !== st.id))}><X size={13} /></button>
                      </div>
                      <div className="row" style={{ marginTop: 10 }}>
                        <Clock size={13} className="dim" />
                        <span className="small muted">Wait</span>
                        <input type="number" min={0} className="input" style={{ width: 70, padding: '5px 8px' }} value={st.delay} onChange={(e) => patchStep(st.id, { delay: Number(e.target.value) })} />
                        <span className="small muted">days, then</span>
                        {st.type === 'email' ? (
                          <select className="select grow" style={{ padding: '5px 30px 5px 8px' }} value={st.templateId || ''} onChange={(e) => patchStep(st.id, { templateId: e.target.value })}>
                            {state.templates.map((t) => <option key={t.id} value={t.id}>send “{t.name}”</option>)}
                          </select>
                        ) : (
                          <input className="input grow" style={{ padding: '5px 8px' }} placeholder="Instructions…" value={st.note || ''} onChange={(e) => patchStep(st.id, { note: e.target.value })} />
                        )}
                      </div>
                    </div>
                  </Reorder.Item>
                )
              })}
            </Reorder.Group>
            <div className="row wrap" style={{ gap: 6, marginTop: 6, paddingLeft: 46 }}>
              {Object.entries(STEP).map(([k, v]) => <button key={k} className="btn sm" onClick={() => addStep(k)}><Plus size={12} /> <v.icon size={12} /> {v.label}</button>)}
            </div>
          </div>
        </div>

        <div className="card" style={{ alignSelf: 'start' }}>
          <div className="card-head">
            <div className="row"><Users size={16} className="orange" /><div className="h2">Enrolled</div><span className="tag">{enrolled.length}</span></div>
            <button className="btn sm primary" onClick={() => { setPick([]); setEnrollOpen(true) }}><UserPlus size={13} /> Enroll</button>
          </div>
          <div style={{ padding: 8, maxHeight: 480, overflowY: 'auto' }}>
            <AnimatePresence initial={false}>
              {enrolled.map((c) => {
                const lead = state.leads.find((l) => l.id === c.leadId)
                const stepIdx = c.id.charCodeAt(c.id.length - 1) % s.steps.length
                return (
                  <motion.div key={c.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="palette-item" style={{ cursor: 'default' }}>
                    <Avatar name={c.name} size={30} />
                    <div className="grow"><div style={{ color: 'var(--text)', fontWeight: 600 }}>{c.name}</div><Link to={`/leads/${c.leadId}`} className="small dim">{lead?.name}</Link></div>
                    <span className="tag">Step {stepIdx + 1}</span>
                    <button className="btn ghost sm icon" onClick={() => update('sequences', id, { enrolled: s.enrolled.filter((x) => x !== c.id) })}><X size={12} /></button>
                  </motion.div>
                )
              })}
            </AnimatePresence>
            {enrolled.length === 0 && <div className="small dim" style={{ padding: 14 }}>No one enrolled yet.</div>}
          </div>
        </div>
      </div>

      <Modal open={enrollOpen} onClose={() => setEnrollOpen(false)} title="Enroll contacts" footer={<><button className="btn ghost" onClick={() => setEnrollOpen(false)}>Cancel</button><button className="btn primary" disabled={!pick.length} onClick={() => { update('sequences', id, { enrolled: [...s.enrolled, ...pick] }); toast(`Enrolled ${pick.length} contacts`); setEnrollOpen(false) }}>Enroll {pick.length || ''}</button></>}>
        <div style={{ maxHeight: 400, overflowY: 'auto' }}>
          {state.contacts.filter((c) => !s.enrolled.includes(c.id)).map((c) => (
            <div key={c.id} className="palette-item" onClick={() => setPick((p) => (p.includes(c.id) ? p.filter((x) => x !== c.id) : [...p, c.id]))}>
              <Check on={pick.includes(c.id)} />
              <Avatar name={c.name} size={26} />
              <div className="grow"><span style={{ color: 'var(--text)' }}>{c.name}</span> <span className="small dim">· {state.leads.find((l) => l.id === c.leadId)?.name}</span></div>
            </div>
          ))}
        </div>
      </Modal>
    </Page>
  )
}
