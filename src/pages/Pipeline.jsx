import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus } from 'lucide-react'
import { useStore, useUi, useCrm, useReadOnly, syncContactFromDeal } from '../store/store'
import { money, sum, day, fmtDate, dueInfo, uid, PAYMENT_METHODS, CLOSE_DAYS_DEFAULT } from '../store/model'
import { Page, PageHead, TypeBadge, spring } from '../components/ui'

export function useDealForm() {
  const { db, mutate } = useStore()
  const { openModal, toast } = useUi()
  const { stageType, contactOptions } = useCrm()
  const readOnly = useReadOnly('pipeline')
  return (existing, stage) => {
    if (!db.contacts.length) return toast('Add a lead first.', 'error')
    // Moving a deal into a Won status asks for the payment first; cancelling leaves the deal where it was.
    const winning = !!(existing && stage && stageType(stage) === 'Won' && stageType(existing.stage) !== 'Won')
    openModal({
      title: winning ? `Close ${existing.title}` : existing ? 'Edit deal' : 'New deal', readOnly, key: (existing?.id || 'new') + (stage || ''),
      values: winning ? { ...existing, stage, close: day() } : existing || { stage },
      saveLabel: winning ? 'Mark as won' : 'Save',
      fields: [
        { name: 'title', label: 'Deal name', required: true, full: true },
        { name: 'contactId', label: 'Lead', type: 'select', options: contactOptions(), default: db.contacts[0]?.id, full: true },
        { name: 'value', label: 'Deal value (USD)', type: 'number', default: 0 },
        { name: 'paidUpfront', label: 'Paid upfront (USD)', type: 'number', default: 0 },
        { name: 'paymentMethod', label: 'Payment method', type: 'select', options: PAYMENT_METHODS.map((m) => [m, m || '—']), default: '' },
        { name: 'stage', label: 'Stage', type: 'select', options: db.stages.map((s) => [s, s]), default: db.stages[0] },
        { name: 'close', label: 'Close date', type: 'date', default: day(CLOSE_DAYS_DEFAULT), full: true },
      ],
      onSave: (data) => {
        const nowWon = stageType(data.stage) === 'Won' && (!existing || stageType(existing.stage) !== 'Won')
        if (existing) mutate((d) => { const x = d.deals.find((y) => y.id === existing.id); Object.assign(x, data); syncContactFromDeal(d, x) }, existing.stage !== data.stage ? `${data.title} moved to ${data.stage}` : null)
        else mutate((d) => { const nd = { id: uid(), ...data }; d.deals.push(nd); syncContactFromDeal(d, nd) }, `New deal: ${data.title}`)
        if (nowWon) { toast(`🎉 ${data.title} won · ${money(data.value)}`); confetti() }
      },
      onDelete: existing && (() => mutate((d) => { d.deals = d.deals.filter((x) => x.id !== existing.id) }, `Deleted deal ${existing.title}`)),
    })
  }
}

export default function Pipeline() {
  const { db, mutate } = useStore()
  const { isOpen, stageType, colorOf, contactOf, contactName } = useCrm()
  const readOnly = useReadOnly('pipeline')
  const dealForm = useDealForm()
  const [drag, setDrag] = useState(null)
  const [over, setOver] = useState(null)
  const open = db.deals.filter(isOpen)

  const drop = (stage) => {
    setOver(null)
    const deal = db.deals.find((d) => d.id === drag)
    setDrag(null)
    if (!deal || deal.stage === stage) return
    // Into a Won status: ask for the payment first; the deal moves (and the win alert goes out) on save.
    if (stageType(stage) === 'Won' && stageType(deal.stage) !== 'Won') return dealForm(deal, stage)
    mutate((d) => {
      const x = d.deals.find((y) => y.id === deal.id)
      const wasOpen = (d.stageTypes[x.stage] || 'Active') === 'Active'
      x.stage = stage
      if (wasOpen && (d.stageTypes[stage] || 'Active') !== 'Active') x.close = day() // dropped into Won or Lost closes today
      syncContactFromDeal(d, x)
    }, `${deal.title} moved to ${stage}`)
  }

  return (
    <Page className="wide-page">
      <PageHead eyebrow={`Pipeline · ${money(sum(open, (d) => d.value))} open across ${open.length} deals`} title="Where deals" glow="take shape">
        {!readOnly && <button className="btn primary" onClick={() => dealForm(null, db.stages[0])}><Plus size={15} /> New deal</button>}
      </PageHead>

      <div className="board">
        {db.stages.map((s, ci) => {
          const deals = db.deals.filter((d) => d.stage === s).sort((a, b) => (isOpen(a) ? (a.close || '').localeCompare(b.close || '') : (b.close || '').localeCompare(a.close || '')))
          const color = colorOf('stages', s)
          return (
            <motion.section key={s} className={'column' + (over === s ? ' drop' : '')} style={{ '--c': color }}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0, transition: { delay: ci * 0.05, duration: 0.45 } }}
              onDragOver={(e) => { if (readOnly) return; e.preventDefault(); over !== s && setOver(s) }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(null) }}
              onDrop={(e) => { e.preventDefault(); drop(s) }}>
              <div className="column-head">
                <div className="row between">
                  <div className="row" style={{ gap: 8, minWidth: 0 }}><span style={{ width: 9, height: 9, borderRadius: 5, background: color, boxShadow: `0 0 10px ${color}`, flexShrink: 0 }} /><b className="ellipsis">{s}</b></div>
                  <TypeBadge type={stageType(s)} />
                </div>
                <div className="row between small" style={{ marginTop: 8 }}>
                  <span className="dim">{deals.length} deal{deals.length === 1 ? '' : 's'}</span>
                  <b>{money(sum(deals, (d) => d.value))}</b>
                </div>
                <div className="col-accent" style={{ background: color }} />
              </div>
              <div className="column-body">
                <AnimatePresence>
                  {deals.map((d) => (
                    <motion.div key={d.id} layout layoutId={d.id} transition={spring} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
                      <div className={'deal' + (drag === d.id ? ' dragging' : '')} draggable={!readOnly}
                        onDragStart={(e) => { setDrag(d.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', d.id) }}
                        onDragEnd={() => { setDrag(null); setOver(null) }}
                        onClick={() => dealForm(d)}>
                        <div style={{ fontWeight: 600 }} className="ellipsis">{d.title}</div>
                        <div className="small dim ellipsis">{[contactOf(d.contactId)?.company, contactName(d.contactId)].filter(Boolean).join(' · ')}</div>
                        <div className="row between" style={{ marginTop: 10 }}>
                          <span className="deal-value">{money(d.value)}</span>
                          <span className="small dim">{isOpen(d) ? dueInfo(d.close).text : fmtDate(d.close)}</span>
                        </div>
                        {d.paidUpfront > 0 && <div className="small" style={{ marginTop: 4, color: 'var(--green)' }}>{money(d.paidUpfront)} paid{d.paymentMethod ? ` · ${d.paymentMethod}` : ''}</div>}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {!readOnly && <button className="btn ghost sm add-deal" onClick={() => dealForm(null, s)}><Plus size={13} /> Add deal</button>}
              </div>
            </motion.section>
          )
        })}
      </div>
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
    const angle = Math.random() * Math.PI * 2, v = 250 + Math.random() * 400
    p.animate([{ transform: 'translate(0,0) rotate(0deg)', opacity: 1 }, { transform: `translate(${Math.cos(angle) * v}px, ${Math.sin(angle) * v + 400}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }], { duration: 1400 + Math.random() * 900, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' })
  }
  setTimeout(() => root.remove(), 2500)
}
