import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, KanbanSquare, List, Calendar, Trophy, XCircle } from 'lucide-react'
import { useStore, useUi, money, annualized, fmtDate, timeAgo } from '../store/store'
import { Page, Tabs, Avatar, UserAvatar, StagePill, AnimatedNumber, spring } from '../components/ui'

export default function Pipeline() {
  const { state, update, add } = useStore()
  const { openModal, toast } = useUi()
  const nav = useNavigate()
  const [mode, setMode] = useState('board')
  const [owner, setOwner] = useState('')
  const [drag, setDrag] = useState(null)
  const [over, setOver] = useState(null)

  const opps = useMemo(() => state.opportunities.filter((o) => !owner || o.ownerId === owner), [state.opportunities, owner])
  const leadName = (id) => state.leads.find((l) => l.id === id)?.name || 'Unknown'
  const active = opps.filter((o) => !['won', 'lost'].includes(o.stage))
  const total = active.reduce((s, o) => s + annualized(o), 0)
  const weighted = active.reduce((s, o) => s + annualized(o) * o.confidence / 100, 0)
  const won = opps.filter((o) => o.stage === 'won').reduce((s, o) => s + annualized(o), 0)

  const drop = (stageId) => {
    setOver(null)
    if (!drag) return
    const o = state.opportunities.find((x) => x.id === drag)
    setDrag(null)
    if (!o || o.stage === stageId) return
    const st = state.oppStages.find((s) => s.id === stageId)
    update('opportunities', o.id, { stage: stageId, confidence: st.probability, ...(st.type !== 'active' ? { closeDate: new Date().toISOString() } : {}) })
    add('activities', { type: 'status', leadId: o.leadId, userId: state.me, body: `Opportunity moved to ${st.label}`, date: new Date().toISOString(), read: true })
    if (st.type === 'won') {
      toast(`🎉 Deal won! ${leadName(o.leadId)} · ${money(annualized(o))}`)
      if (state.leads.find((l) => l.id === o.leadId)?.status !== 'customer') update('leads', o.leadId, { status: 'customer' })
      confetti()
    } else toast(`Moved to ${st.label}`)
  }

  return (
    <Page className="">
      <div className="page-head">
        <div>
          <div className="h1">Opportunities</div>
          <p>Drag deals between stages to update your pipeline.</p>
        </div>
        <div className="row">
          <select className="select" style={{ width: 170 }} value={owner} onChange={(e) => setOwner(e.target.value)}>
            <option value="">All reps</option>
            {state.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
          <Tabs value={mode} onChange={setMode} tabs={[{ value: 'board', label: 'Board', icon: KanbanSquare }, { value: 'list', label: 'List', icon: List }]} />
          <button className="btn primary" onClick={() => openModal('opportunity')}><Plus size={15} /> New Opportunity</button>
        </div>
      </div>

      <div className="kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        {[['Open pipeline', total], ['Weighted', weighted], ['Won', won], ['Active deals', active.length]].map(([l, v], i) => (
          <motion.div key={l} className="card kpi" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }} style={{ padding: '14px 18px' }}>
            <div className="kpi-label">{l}</div>
            <div className="kpi-value" style={{ fontSize: 22, marginTop: 4 }}><AnimatedNumber value={v} format={(n) => (l === 'Active deals' ? Math.round(n) : money(n))} /></div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {mode === 'board' ? (
          <motion.div key="board" className="board" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {state.oppStages.map((st, ci) => {
              const items = opps.filter((o) => o.stage === st.id).sort((a, b) => annualized(b) - annualized(a))
              const sum = items.reduce((s, o) => s + annualized(o), 0)
              const color = st.type === 'won' ? 'var(--green)' : st.type === 'lost' ? 'var(--red)' : 'var(--orange)'
              return (
                <motion.div
                  key={st.id}
                  className={'column' + (over === st.id ? ' drop' : '')}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: ci * 0.06, duration: 0.45 } }}
                  onDragOver={(e) => { e.preventDefault(); over !== st.id && setOver(st.id) }}
                  onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(null) }}
                  onDrop={() => drop(st.id)}
                >
                  <div className="column-head">
                    <div className="row between">
                      <div className="row" style={{ gap: 8 }}>
                        {st.type === 'won' ? <Trophy size={14} color={color} /> : st.type === 'lost' ? <XCircle size={14} color={color} /> : <span style={{ width: 8, height: 8, borderRadius: 4, background: color, boxShadow: `0 0 10px ${color}` }} />}
                        <b>{st.label}</b>
                        <span className="tag">{items.length}</span>
                      </div>
                      <span className="small dim">{st.probability}%</span>
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 18, marginTop: 8, letterSpacing: '-.02em' }}>{money(sum)}</div>
                    <div className="progress" style={{ marginTop: 8, height: 3 }}><motion.div style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${total ? Math.min(100, (sum / Math.max(total, 1)) * 100) : 0}%` }} transition={{ duration: 1 }} /></div>
                  </div>
                  <div className="column-body">
                    <AnimatePresence>
                      {items.map((o) => (
                        <motion.div
                          key={o.id}
                          layout
                          layoutId={o.id}
                          transition={spring}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                        >
                          <div
                            className={'deal' + (drag === o.id ? ' dragging' : '')}
                            draggable
                            onDragStart={(e) => { setDrag(o.id); e.dataTransfer.effectAllowed = 'move' }}
                            onDragEnd={() => { setDrag(null); setOver(null) }}
                            onClick={() => nav(`/leads/${o.leadId}`)}
                          >
                            <div className="row between">
                              <div style={{ fontWeight: 600 }} className="ellipsis">{leadName(o.leadId)}</div>
                              <UserAvatar id={o.ownerId} size={22} />
                            </div>
                            <div className="deal-value" style={{ marginTop: 6 }}>{money(o.value)}<span className="small dim" style={{ fontWeight: 500 }}>{o.period === 'monthly' ? ' /mo' : o.period === 'annual' ? ' /yr' : ''}</span></div>
                            <div className="small dim ellipsis" style={{ marginTop: 2 }}>{o.note}</div>
                            <div className="row between small" style={{ marginTop: 10 }}>
                              <span className="row dim" style={{ gap: 4 }}><Calendar size={11} />{fmtDate(o.closeDate)}</span>
                              <span className="tag orange">{o.confidence}%</span>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    {items.length === 0 && <div className="small dim" style={{ textAlign: 'center', padding: 24, border: '1px dashed var(--line-2)', borderRadius: 12 }}>Drop deals here</div>}
                  </div>
                </motion.div>
              )
            })}
          </motion.div>
        ) : (
          <motion.div key="list" className="card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Lead</th><th>Value</th><th>Annualized</th><th>Stage</th><th>Confidence</th><th>Close date</th><th>Owner</th><th>Created</th></tr></thead>
                <tbody>
                  {[...opps].sort((a, b) => new Date(a.closeDate) - new Date(b.closeDate)).map((o, i) => (
                    <motion.tr key={o.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i * 0.015, 0.3) } }} onClick={() => openModal('opportunity', { opp: o })}>
                      <td><div className="row"><Avatar name={leadName(o.leadId)} size={26} /><b>{leadName(o.leadId)}</b></div></td>
                      <td>{money(o.value)} <span className="dim small">{o.period.replace('_', '-')}</span></td>
                      <td style={{ fontWeight: 700 }}>{money(annualized(o))}</td>
                      <td><StagePill stage={o.stage} /></td>
                      <td style={{ width: 140 }}><div className="row"><div className="progress grow"><div style={{ width: o.confidence + '%' }} /></div><span className="small dim">{o.confidence}%</span></div></td>
                      <td className="muted">{fmtDate(o.closeDate, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                      <td><UserAvatar id={o.ownerId} /></td>
                      <td className="muted">{timeAgo(o.createdAt)}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Page>
  )
}

function confetti() {
  const colors = ['#ff6a00', '#ff8f3d', '#ffb27a', '#ffffff', '#ffb020']
  const root = document.createElement('div')
  root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:200;overflow:hidden'
  document.body.appendChild(root)
  for (let i = 0; i < 90; i++) {
    const p = document.createElement('div')
    const size = 6 + Math.random() * 6
    p.style.cssText = `position:absolute;left:50%;top:40%;width:${size}px;height:${size * 0.5}px;background:${colors[i % colors.length]};border-radius:2px`
    root.appendChild(p)
    const angle = Math.random() * Math.PI * 2
    const v = 250 + Math.random() * 400
    p.animate([
      { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
      { transform: `translate(${Math.cos(angle) * v}px, ${Math.sin(angle) * v + 400}px) rotate(${Math.random() * 900}deg)`, opacity: 0 },
    ], { duration: 1400 + Math.random() * 900, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' })
  }
  setTimeout(() => root.remove(), 2500)
}
