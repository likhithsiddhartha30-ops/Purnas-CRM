import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Search, SlidersHorizontal, X, Users } from 'lucide-react'
import { useStore, useUi, useCrm, useReadOnly, syncDealsFromContact } from '../store/store'
import { money, sum, day, fmtDate, uid } from '../store/model'
import { Page, PageHead, Tag, Person, Empty, spring } from '../components/ui'

const VIEW_KEY = 'purna-crm-leads-view'
const ADDED_OPTS = [[0, 'Any time'], [7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days']]
const DEAL_OPTS = [['any', 'Any'], ['open', 'Has an open deal'], ['won', 'Has a won deal'], ['none', 'No deals']]
const NEXT_OPTS = [['any', 'Any'], ['call', 'Call booked'], ['task', 'Open task'], ['none', 'Nothing planned']]
export const canon = (f = {}) => ({
  statuses: [...(f.statuses || [])].sort(), sources: [...(f.sources || [])].sort(),
  added: Number(f.added) || 0, deal: f.deal || 'any', next: f.next || 'any', minValue: Number(f.minValue) || 0,
})
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b))
const optLabel = (opts, v) => opts.find((o) => String(o[0]) === String(v))?.[1] || v

// The lead form, shared with any page that edits a lead.
export function useContactForm() {
  const { db, mutate } = useStore()
  const { openModal } = useUi()
  const readOnly = useReadOnly('leads')
  return (existing) => openModal({
    title: existing ? 'Edit lead' : 'New lead', readOnly, key: existing?.id || 'new-lead',
    values: existing || {},
    fields: [
      { name: 'name', label: 'Full name', required: true, full: true },
      { name: 'company', label: 'Company' },
      { name: 'status', label: 'Lead stage', type: 'select', options: db.statuses.map((s) => [s, s]), default: db.statuses[0] },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'phone', label: 'Phone', type: 'tel' },
      { name: 'source', label: 'Source', type: 'select', options: db.sources.map((s) => [s, s]), default: db.sources[0] },
      { name: 'created', label: 'Added on', type: 'date', default: day() },
      { name: 'notes', label: 'Notes', type: 'textarea', full: true },
    ],
    onSave: (data) => {
      if (existing) mutate((d) => { const c = d.contacts.find((x) => x.id === existing.id); Object.assign(c, data); syncDealsFromContact(d, c) }, `Updated lead ${data.name}`)
      else mutate((d) => { d.contacts.push({ id: uid(), ...data }) }, `New lead: ${data.name} (${data.source})`)
    },
    onDelete: existing && (() => mutate((d) => {
      d.contacts = d.contacts.filter((c) => c.id !== existing.id)
      d.deals = d.deals.filter((x) => x.contactId !== existing.id)
      d.tasks = d.tasks.filter((t) => t.contactId !== existing.id)
      d.calls = d.calls.filter((c) => c.contactId !== existing.id)
    }, `Removed lead ${existing.name}`)),
  })
}

export default function Leads() {
  const { db, mutate } = useStore()
  const { openModal } = useUi()
  const { isOpen, isWon, colorOf } = useCrm()
  const readOnly = useReadOnly('leads')
  const contactForm = useContactForm()
  const [viewId, setViewId] = useState(() => localStorage.getItem(VIEW_KEY) || 'all')
  const view = db.views.find((v) => v.id === viewId)
  const [filters, setFilters] = useState(() => canon(view?.filters))
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')

  const match = useMemo(() => (c, f) => {
    if (f.statuses.length && !f.statuses.includes(c.status)) return false
    if (f.sources.length && !f.sources.includes(c.source)) return false
    if (f.added && c.created < day(-f.added)) return false
    const deals = db.deals.filter((d) => d.contactId === c.id)
    if (f.deal === 'open' && !deals.some(isOpen)) return false
    if (f.deal === 'won' && !deals.some(isWon)) return false
    if (f.deal === 'none' && deals.length) return false
    if (f.minValue && sum(deals, (d) => d.value) < f.minValue) return false
    if (f.next !== 'any') {
      const call = db.calls.some((k) => k.contactId === c.id && k.status === 'Scheduled' && k.date >= day())
      const task = db.tasks.some((t) => t.contactId === c.id && !t.done)
      if (f.next === 'call' && !call) return false
      if (f.next === 'task' && !task) return false
      if (f.next === 'none' && (call || task)) return false
    }
    return true
  }, [db, isOpen, isWon])

  const pickView = (id) => {
    setViewId(id); localStorage.setItem(VIEW_KEY, id)
    setFilters(canon(db.views.find((v) => v.id === id)?.filters))
  }
  const ql = q.toLowerCase()
  const rows = db.contacts
    .filter((c) => match(c, filters) && [c.name, c.company, c.email, c.phone].join(' ').toLowerCase().includes(ql))
    .sort((a, b) => b.created.localeCompare(a.created))

  const toggleMulti = (key, v) => setFilters((f) => ({ ...f, [key]: f[key].includes(v) ? f[key].filter((x) => x !== v) : [...f[key], v] }))
  const setSingle = (key, v) => setFilters((f) => ({ ...f, [key]: key === 'added' ? Number(v) : v }))

  const chips = []
  filters.statuses.forEach((v) => chips.push(['statuses', v, `Stage: ${v}`]))
  filters.sources.forEach((v) => chips.push(['sources', v, `Source: ${v}`]))
  if (filters.added) chips.push(['added', '', `Added: ${optLabel(ADDED_OPTS, filters.added).toLowerCase()}`])
  if (filters.deal !== 'any') chips.push(['deal', '', optLabel(DEAL_OPTS, filters.deal)])
  if (filters.next !== 'any') chips.push(['next', '', `Next step: ${optLabel(NEXT_OPTS, filters.next).toLowerCase()}`])
  if (filters.minValue) chips.push(['minValue', '', `Deals ≥ ${money(filters.minValue)}`])
  const dirty = !same(filters, view?.filters)
  const clearChip = (k, v) => setFilters((f) => ({ ...f, [k]: Array.isArray(f[k]) ? f[k].filter((x) => x !== v) : canon()[k] }))

  const nameView = (title, value, onSave) => openModal({ title, key: title, values: { name: value }, saveLabel: 'Save view', fields: [{ name: 'name', label: 'View name', required: true, full: true }], onSave: ({ name }) => onSave(name) })
  const saveAs = () => nameView('Save smart view', '', (name) => {
    const v = { id: uid(), name, filters: canon(filters) }
    mutate((d) => { d.views.push(v) }, `Smart view "${name}" created`)
    setViewId(v.id); localStorage.setItem(VIEW_KEY, v.id)
  })
  const updateView = () => mutate((d) => { d.views.find((v) => v.id === view.id).filters = canon(filters) }, `Smart view "${view.name}" updated`)
  const renameView = () => nameView('Rename smart view', view.name, (name) => mutate((d) => { d.views.find((v) => v.id === view.id).name = name }))
  const [confirmDel, setConfirmDel] = useState(false)
  const deleteView = () => { mutate((d) => { d.views = d.views.filter((v) => v.id !== view.id) }); setConfirmDel(false); pickView('all') }

  const count = (f) => db.contacts.filter((c) => match(c, canon(f))).length
  const Chip = ({ on, color, children, ...p }) => (
    <motion.button type="button" whileTap={{ scale: 0.94 }} className={'fchip' + (on ? ' on' : '')} aria-pressed={on} {...p}>
      {color && <i style={{ background: color }} />}{children}
    </motion.button>
  )

  return (
    <Page>
      <PageHead eyebrow={`Leads · ${rows.length} of ${db.contacts.length}`} title="The people" glow="behind it">
        {!readOnly && <button className="btn primary" onClick={() => contactForm()}><Plus size={15} /> New lead</button>}
      </PageHead>

      <div className="views">
        {[{ id: 'all', name: 'All leads', n: db.contacts.length }, ...db.views.map((v) => ({ ...v, n: count(v.filters) }))].map((v) => (
          <button key={v.id} type="button" className={'view-tab' + (viewId === v.id || (!view && v.id === 'all') ? ' on' : '')} onClick={() => pickView(v.id)} aria-pressed={viewId === v.id}>
            {(viewId === v.id || (!view && v.id === 'all')) && <motion.span layoutId="view-bg" className="view-bg" transition={spring} />}
            <span>{v.name}</span><span className="n">{v.n}</span>
          </button>
        ))}
        <button type="button" className="view-tab add" onClick={() => { pickView('all'); setOpen(true) }}><Plus size={12} /> New smart view</button>
      </div>

      <div className="row wrap" style={{ marginBottom: 12 }}>
        <div className="input-icon" style={{ flex: 1, minWidth: 240, maxWidth: 420 }}><Search size={15} /><input className="input" type="search" placeholder="Search name, company, email or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <button type="button" className={'btn' + (open ? ' active-btn' : '')} onClick={() => setOpen(!open)} aria-expanded={open}>
          <SlidersHorizontal size={14} /> Filters {chips.length > 0 && <span className="count-dot">{chips.length}</span>}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div className="card filter-panel" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} style={{ overflow: 'hidden' }}>
            <div style={{ padding: 18 }}>
              <div className="fgroup"><div className="flabel">Lead stage <span>any of</span></div><div className="fchips">{db.statuses.map((v) => <Chip key={v} on={filters.statuses.includes(v)} color={colorOf('statuses', v)} onClick={() => toggleMulti('statuses', v)}>{v}</Chip>)}</div></div>
              <div className="fgroup"><div className="flabel">Source <span>any of</span></div><div className="fchips">{db.sources.map((v) => <Chip key={v} on={filters.sources.includes(v)} color={colorOf('sources', v)} onClick={() => toggleMulti('sources', v)}>{v}</Chip>)}</div></div>
              <div className="fgrid">
                <div className="fgroup"><div className="flabel">Added</div><div className="fchips">{ADDED_OPTS.map(([v, l]) => <Chip key={v} on={filters.added === v} onClick={() => setSingle('added', v)}>{l}</Chip>)}</div></div>
                <div className="fgroup"><div className="flabel">Deals</div><div className="fchips">{DEAL_OPTS.map(([v, l]) => <Chip key={v} on={filters.deal === v} onClick={() => setSingle('deal', v)}>{l}</Chip>)}</div></div>
                <div className="fgroup"><div className="flabel">Next step</div><div className="fchips">{NEXT_OPTS.map(([v, l]) => <Chip key={v} on={filters.next === v} onClick={() => setSingle('next', v)}>{l}</Chip>)}</div></div>
                <div className="fgroup"><div className="flabel">Total deal value at least</div><input className="input" type="number" min="0" step="500" placeholder="$0" value={filters.minValue || ''} onChange={(e) => setFilters((f) => ({ ...f, minValue: Math.max(0, Number(e.target.value) || 0) }))} aria-label="Minimum total deal value" style={{ maxWidth: 180 }} /></div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(chips.length > 0 || view) && (
          <motion.div className="filter-summary" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
            {view && <span className="view-name">{view.name}{dirty ? ' · edited' : ''}</span>}
            <AnimatePresence>
              {chips.map(([k, v, label]) => (
                <motion.span key={k + v} layout className="active-chip" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
                  {label}<button type="button" onClick={() => clearChip(k, v)} aria-label={`Remove filter: ${label}`}><X size={11} /></button>
                </motion.span>
              ))}
            </AnimatePresence>
            {chips.length > 0 && <button type="button" className="link small" onClick={() => setFilters(canon())}>Clear all</button>}
            <span className="grow" />
            {view && dirty && <button type="button" className="btn sm" onClick={updateView}>Save changes</button>}
            {dirty && chips.length > 0 && <button type="button" className="btn sm primary" onClick={saveAs}>Save as smart view</button>}
            {view && <button type="button" className="btn sm ghost" onClick={renameView}>Rename</button>}
            {view && (confirmDel
              ? <><span className="small muted">Delete “{view.name}”? Leads stay.</span><button type="button" className="btn sm danger" onClick={deleteView}>Delete</button><button type="button" className="btn sm ghost" onClick={() => setConfirmDel(false)}>Keep</button></>
              : <button type="button" className="btn sm ghost danger" onClick={() => setConfirmDel(true)}>Delete view</button>)}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="card">
        <div className="table-wrap" style={{ maxHeight: 'calc(100vh - 330px)' }}>
          <table className="table">
            <thead><tr><th>Name</th><th>Contact</th><th>Source</th><th>Lead stage</th><th className="num">Deal value</th><th>Added</th></tr></thead>
            <tbody>
              <AnimatePresence initial={false}>
                {rows.map((c, i) => (
                  <motion.tr key={c.id} layout="position" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i * 0.015, 0.3) } }} exit={{ opacity: 0, x: -20 }} onClick={() => contactForm(c)}>
                    <td><Person name={c.name} meta={c.company} /></td>
                    <td>{c.email}<div className="small dim">{c.phone}</div></td>
                    <td><Tag kind="sources" name={c.source} /></td>
                    <td><Tag kind="statuses" name={c.status} /></td>
                    <td className="num" style={{ fontWeight: 700 }}>{money(sum(db.deals.filter((d) => d.contactId === c.id), (d) => d.value))}</td>
                    <td className="muted">{fmtDate(c.created)}</td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {rows.length === 0 && <Empty icon={Users} title={db.contacts.length ? 'No one matches' : 'No leads yet'} sub={db.contacts.length ? 'Try a different search, or loosen the filters.' : 'Add your first lead, or import a CSV on the Integrations page.'} />}
        </div>
      </div>
    </Page>
  )
}
