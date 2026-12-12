import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Plus, Star, Download, Upload, Trash2, UserCog, Tag, Filter, Bookmark, ChevronUp, ChevronDown, Building2, X } from 'lucide-react'
import { useStore, useUi, money, annualized, timeAgo } from '../store/store'
import { Page, StatusPill, UserAvatar, Avatar, Check, Modal, spring } from '../components/ui'
import { Dropdown } from '../components/Layout'

export default function Leads() {
  const { state, update, updateMany, removeLeads, add, remove } = useStore()
  const { openModal, toast } = useUi()
  const nav = useNavigate()
  const [viewId, setViewId] = useState('sv_all')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState([])
  const [owner, setOwner] = useState('')
  const [sort, setSort] = useState({ key: 'lastActivity', dir: -1 })
  const [sel, setSel] = useState([])
  const [menu, setMenu] = useState(null)
  const [saveOpen, setSaveOpen] = useState(false)
  const [viewName, setViewName] = useState('')
  const fileRef = useRef()

  const view = state.smartViews.find((v) => v.id === viewId) || state.smartViews[0]

  const rows = useMemo(() => {
    const lastAct = {}
    state.activities.forEach((a) => { if (new Date(a.date) <= Date.now() && (!lastAct[a.leadId] || a.date > lastAct[a.leadId])) lastAct[a.leadId] = a.date })
    let r = state.leads.map((l) => {
      const opps = state.opportunities.filter((o) => o.leadId === l.id && !['lost'].includes(o.stage))
      const contacts = state.contacts.filter((c) => c.leadId === l.id)
      return { ...l, contacts, value: opps.reduce((s, o) => s + annualized(o), 0), lastActivity: lastAct[l.id] || l.createdAt }
    })
    const f = view.filters || {}
    if (f.status) r = r.filter((l) => f.status.includes(l.status))
    if (f.ownerId) r = r.filter((l) => l.ownerId === f.ownerId)
    if (f.starred) r = r.filter((l) => l.starred)
    if (f.q) r = r.filter((l) => (l.name + l.url + l.industry).toLowerCase().includes(f.q.toLowerCase()))
    if (status.length) r = r.filter((l) => status.includes(l.status))
    if (owner) r = r.filter((l) => l.ownerId === owner)
    if (q) {
      const s = q.toLowerCase()
      r = r.filter((l) => (l.name + ' ' + l.url + ' ' + l.industry + ' ' + l.contacts.map((c) => c.name + c.email).join(' ')).toLowerCase().includes(s))
    }
    r.sort((a, b) => {
      const x = a[sort.key], y = b[sort.key]
      return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * sort.dir
    })
    return r
  }, [state, view, q, status, owner, sort])

  const toggleSort = (key) => setSort((s) => ({ key, dir: s.key === key ? -s.dir : -1 }))
  const allSel = rows.length > 0 && rows.every((r) => sel.includes(r.id))
  const SortIcon = ({ k }) => sort.key === k ? (sort.dir === 1 ? <ChevronUp size={12} /> : <ChevronDown size={12} />) : null

  const exportCsv = () => {
    const head = ['Company', 'Website', 'Status', 'Industry', 'Owner', 'Contacts', 'Value']
    const lines = rows.map((l) => [l.name, l.url, l.status, l.industry, state.users.find((u) => u.id === l.ownerId)?.name, l.contacts.map((c) => c.name).join('; '), l.value])
    const csv = [head, ...lines].map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'leads.csv'
    a.click()
    toast(`Exported ${rows.length} leads`)
  }
  const importCsv = (e) => {
    const file = e.target.files[0]
    if (!file) return
    file.text().then((txt) => {
      const [head, ...lines] = txt.trim().split(/\r?\n/)
      const cols = head.split(',').map((h) => h.replace(/"/g, '').trim().toLowerCase())
      let n = 0
      lines.forEach((line) => {
        const vals = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((v) => v.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"'))
        const get = (k) => vals[cols.findIndex((c) => c.includes(k))] || ''
        const name = get('company') || get('name')
        if (!name) return
        const lead = add('leads', { name, url: get('web') || get('url'), industry: get('industry'), status: 'potential', ownerId: state.me, description: '', source: 'Import', employees: '1-10' })
        if (get('contact') || get('email')) add('contacts', { leadId: lead.id, name: get('contact') || get('email'), email: get('email'), phone: get('phone'), title: get('title') })
        n++
      })
      toast(`Imported ${n} leads`)
    })
    e.target.value = ''
  }
  const saveView = () => {
    if (!viewName.trim()) return
    const v = add('smartViews', { name: viewName, filters: { status: status.length ? status : undefined, ownerId: owner || undefined, q: q || undefined } })
    setViewId(v.id); setSaveOpen(false); setViewName(''); setStatus([]); setOwner(''); setQ('')
    toast('Smart View saved')
  }
  const hasFilters = status.length || owner || q

  return (
    <Page>
      <div className="page-head">
        <div>
          <div className="h1">Leads</div>
          <p>{rows.length} of {state.leads.length} companies · {money(rows.reduce((s, r) => s + r.value, 0))} in open value</p>
        </div>
        <div className="row">
          <input type="file" accept=".csv" ref={fileRef} hidden onChange={importCsv} />
          <button className="btn" onClick={() => fileRef.current.click()}><Upload size={15} /> Import</button>
          <button className="btn" onClick={exportCsv}><Download size={15} /> Export</button>
          <button className="btn primary" onClick={() => openModal('lead')}><Plus size={15} /> New Lead</button>
        </div>
      </div>

      {/* Smart views */}
      <div className="row wrap" style={{ marginBottom: 14, gap: 6 }}>
        {state.smartViews.map((v) => (
          <motion.button key={v.id} onClick={() => { setViewId(v.id); setSel([]) }} className={'btn sm' + (v.id === viewId ? '' : ' ghost')} style={{ position: 'relative', ...(v.id === viewId ? { borderColor: 'var(--orange)', color: 'var(--orange-2)', background: 'var(--orange-dim)' } : {}) }} whileTap={{ scale: 0.95 }}>
            <Bookmark size={13} /> {v.name}
            {!v.system && v.id === viewId && <span onClick={(e) => { e.stopPropagation(); remove('smartViews', v.id); setViewId('sv_all'); toast('Smart View deleted') }} style={{ display: 'flex', marginLeft: 2 }}><X size={12} /></span>}
          </motion.button>
        ))}
      </div>

      <div className="card">
        <div className="row wrap" style={{ padding: 14, borderBottom: '1px solid var(--line)', gap: 8 }}>
          <div className="input-icon" style={{ width: 300 }}>
            <Search size={15} />
            <input className="input" placeholder="Search companies, contacts, emails…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div style={{ position: 'relative' }}>
            <button className="btn" onClick={() => setMenu(menu === 'status' ? null : 'status')}><Filter size={14} /> Status {status.length > 0 && <span className="tag orange">{status.length}</span>}</button>
            <Dropdown open={menu === 'status'} onClose={() => setMenu(null)} align="left" width={200}>
              {state.leadStatuses.map((s) => (
                <div key={s.id} className="palette-item" onClick={() => setStatus((x) => x.includes(s.id) ? x.filter((y) => y !== s.id) : [...x, s.id])}>
                  <Check on={status.includes(s.id)} /> <span className="dot" style={{ width: 8, height: 8, borderRadius: 4, background: s.color }} /> {s.label}
                </div>
              ))}
            </Dropdown>
          </div>
          <select className="select" style={{ width: 170 }} value={owner} onChange={(e) => setOwner(e.target.value)}>
            <option value="">Any owner</option>
            {state.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
          <AnimatePresence>
            {hasFilters && (
              <motion.div className="row" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} style={{ gap: 6 }}>
                <button className="btn ghost sm" onClick={() => { setStatus([]); setOwner(''); setQ('') }}>Clear</button>
                <button className="btn sm" onClick={() => setSaveOpen(true)}><Bookmark size={13} /> Save as Smart View</button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="table-wrap" style={{ maxHeight: 'calc(100vh - 330px)' }}>
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 40 }}><Check on={allSel} onChange={(v) => setSel(v ? rows.map((r) => r.id) : [])} /></th>
                <th className="sortable" onClick={() => toggleSort('name')}>Company <SortIcon k="name" /></th>
                <th className="sortable" onClick={() => toggleSort('status')}>Status <SortIcon k="status" /></th>
                <th>Contacts</th>
                <th className="sortable" onClick={() => toggleSort('value')}>Opp. value <SortIcon k="value" /></th>
                <th className="sortable" onClick={() => toggleSort('industry')}>Industry <SortIcon k="industry" /></th>
                <th>Owner</th>
                <th className="sortable" onClick={() => toggleSort('lastActivity')}>Last activity <SortIcon k="lastActivity" /></th>
                <th style={{ width: 40 }} />
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {rows.map((l, i) => (
                  <motion.tr key={l.id} layout="position" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i * 0.015, 0.3) } }} exit={{ opacity: 0, x: -20 }} className={sel.includes(l.id) ? 'selected' : ''} onClick={() => nav(`/leads/${l.id}`)}>
                    <td><Check on={sel.includes(l.id)} onChange={(v) => setSel((s) => v ? [...s, l.id] : s.filter((x) => x !== l.id))} /></td>
                    <td>
                      <div className="row">
                        <Avatar name={l.name} size={30} />
                        <div><div style={{ fontWeight: 600 }}>{l.name}</div><div className="small dim">{l.url}</div></div>
                      </div>
                    </td>
                    <td><StatusPill status={l.status} /></td>
                    <td><div className="row" style={{ gap: 0 }}>{l.contacts.slice(0, 3).map((c, j) => <span key={c.id} style={{ marginLeft: j ? -8 : 0, border: '2px solid #0f0f0f', borderRadius: '50%' }}><Avatar name={c.name} size={24} /></span>)}<span className="small dim" style={{ marginLeft: 6 }}>{l.contacts.length}</span></div></td>
                    <td style={{ fontWeight: 700 }}>{l.value ? money(l.value) : <span className="dim">—</span>}</td>
                    <td className="muted">{l.industry}</td>
                    <td><UserAvatar id={l.ownerId} /></td>
                    <td className="muted">{timeAgo(l.lastActivity)}</td>
                    <td>
                      <motion.button whileTap={{ scale: 0.7 }} whileHover={{ scale: 1.2 }} onClick={(e) => { e.stopPropagation(); update('leads', l.id, { starred: !l.starred }) }}>
                        <Star size={15} fill={l.starred ? 'var(--orange)' : 'none'} color={l.starred ? 'var(--orange)' : '#555'} />
                      </motion.button>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {rows.length === 0 && <div className="empty"><Building2 size={40} /><div>No leads match this view.</div></div>}
        </div>
      </div>

      {/* Bulk bar */}
      <AnimatePresence>
        {sel.length > 0 && (
          <motion.div className="bulkbar" initial={{ y: 80, opacity: 0, x: '-50%' }} animate={{ y: 0, opacity: 1, x: '-50%' }} exit={{ y: 80, opacity: 0, x: '-50%' }} transition={spring}>
            <b><span className="orange">{sel.length}</span> selected</b>
            <div style={{ width: 1, height: 22, background: 'var(--line-2)', margin: '0 6px' }} />
            <div style={{ position: 'relative' }}>
              <button className="btn sm" onClick={() => setMenu(menu === 'bstatus' ? null : 'bstatus')}><Tag size={13} /> Status</button>
              <BulkMenu open={menu === 'bstatus'} onClose={() => setMenu(null)} items={state.leadStatuses.map((s) => [s.id, s.label])} onPick={(v) => { updateMany('leads', sel, { status: v }); toast(`Updated ${sel.length} leads`); setMenu(null) }} />
            </div>
            <div style={{ position: 'relative' }}>
              <button className="btn sm" onClick={() => setMenu(menu === 'bowner' ? null : 'bowner')}><UserCog size={13} /> Assign</button>
              <BulkMenu open={menu === 'bowner'} onClose={() => setMenu(null)} items={state.users.map((u) => [u.id, u.name])} onPick={(v) => { updateMany('leads', sel, { ownerId: v }); toast(`Reassigned ${sel.length} leads`); setMenu(null) }} />
            </div>
            <button className="btn sm danger" onClick={() => { removeLeads(sel); toast(`Deleted ${sel.length} leads`); setSel([]) }}><Trash2 size={13} /> Delete</button>
            <button className="btn ghost sm icon" onClick={() => setSel([])}><X size={14} /></button>
          </motion.div>
        )}
      </AnimatePresence>

      <Modal open={saveOpen} onClose={() => setSaveOpen(false)} title="Save Smart View" footer={<><button className="btn ghost" onClick={() => setSaveOpen(false)}>Cancel</button><button className="btn primary" onClick={saveView}>Save</button></>}>
        <label className="label">Name</label>
        <input autoFocus className="input" value={viewName} onChange={(e) => setViewName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveView()} placeholder="e.g. Hot SaaS leads" />
      </Modal>
    </Page>
  )
}

function BulkMenu({ open, onClose, items, onPick }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} style={{ position: 'absolute', bottom: 'calc(100% + 10px)', left: 0, width: 190, background: '#121212', border: '1px solid var(--line-2)', borderRadius: 12, padding: 6, boxShadow: '0 20px 40px rgba(0,0,0,.8)' }}>
          {items.map(([v, l]) => <div key={v} className="palette-item" onClick={() => onPick(v)}>{l}</div>)}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
