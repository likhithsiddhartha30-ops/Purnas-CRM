import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Plus, Phone, Mail, LayoutGrid, List, Trash2, Pencil, Users } from 'lucide-react'
import { useStore, useUi, timeAgo } from '../store/store'
import { Page, Avatar, StatusPill, Tabs, Spotlight, Empty } from '../components/ui'
import { useCall } from '../components/Modals'

export default function Contacts() {
  const { state, remove } = useStore()
  const { openModal, toast } = useUi()
  const startCall = useCall()
  const [q, setQ] = useState('')
  const [mode, setMode] = useState('grid')

  const rows = useMemo(() => {
    const s = q.toLowerCase()
    return state.contacts
      .map((c) => {
        const lead = state.leads.find((l) => l.id === c.leadId)
        const last = state.activities.filter((a) => a.contactId === c.id && new Date(a.date) <= Date.now()).sort((a, b) => new Date(b.date) - new Date(a.date))[0]
        return { ...c, lead, last }
      })
      .filter((c) => c.lead && (c.name + c.email + c.title + c.lead.name).toLowerCase().includes(s))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [state, q])

  return (
    <Page>
      <div className="page-head">
        <div><div className="h1">Contacts</div><p>{rows.length} people across {new Set(rows.map((r) => r.leadId)).size} companies</p></div>
        <div className="row">
          <div className="input-icon" style={{ width: 280 }}><Search size={15} /><input className="input" placeholder="Search people…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Tabs value={mode} onChange={setMode} tabs={[{ value: 'grid', label: '', icon: LayoutGrid }, { value: 'list', label: '', icon: List }]} />
          <button className="btn primary" onClick={() => openModal('contact')}><Plus size={15} /> New Contact</button>
        </div>
      </div>

      {rows.length === 0 && <Empty icon={Users} title="No contacts found" />}

      <AnimatePresence mode="wait">
        {mode === 'grid' ? (
          <motion.div key="grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
            {rows.map((c, i) => (
              <motion.div key={c.id} layout initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: Math.min(i * 0.02, 0.4), duration: 0.4 } }}>
                <Spotlight className="pad hover-lift" style={{ padding: 18, height: '100%' }}>
                  <div className="row" style={{ position: 'relative' }}>
                    <Avatar name={c.name} size={44} />
                    <div className="grow">
                      <div style={{ fontWeight: 700, fontSize: 15 }} className="ellipsis">{c.name}</div>
                      <div className="small dim ellipsis">{c.title}</div>
                    </div>
                    <button className="btn ghost sm icon" onClick={() => openModal('contact', { contact: c })}><Pencil size={13} /></button>
                  </div>
                  <Link to={`/leads/${c.leadId}`} className="row small" style={{ marginTop: 14, gap: 8, position: 'relative' }}>
                    <span className="link">{c.lead.name}</span><StatusPill status={c.lead.status} />
                  </Link>
                  <div className="small muted col" style={{ gap: 4, marginTop: 12, position: 'relative' }}>
                    <span className="row ellipsis" style={{ gap: 6 }}><Mail size={12} />{c.email}</span>
                    <span className="row" style={{ gap: 6 }}><Phone size={12} />{c.phone}</span>
                  </div>
                  <div className="row" style={{ gap: 6, marginTop: 14, position: 'relative' }}>
                    <button className="btn sm grow" onClick={() => startCall(c)}><Phone size={12} /> Call</button>
                    <button className="btn sm grow" onClick={() => openModal('email', { leadId: c.leadId, contactId: c.id })}><Mail size={12} /> Email</button>
                  </div>
                  <div className="small dim" style={{ marginTop: 10, position: 'relative' }}>Last contacted {c.last ? timeAgo(c.last.date) : 'never'}</div>
                </Spotlight>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div key="list" className="card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Name</th><th>Company</th><th>Title</th><th>Email</th><th>Phone</th><th>Last contacted</th><th /></tr></thead>
                <tbody>
                  {rows.map((c, i) => (
                    <motion.tr key={c.id} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: Math.min(i * 0.01, 0.3) } }}>
                      <td><div className="row"><Avatar name={c.name} size={28} /><b>{c.name}</b></div></td>
                      <td><Link to={`/leads/${c.leadId}`} className="link">{c.lead.name}</Link></td>
                      <td className="muted">{c.title}</td>
                      <td className="muted">{c.email}</td>
                      <td className="muted">{c.phone}</td>
                      <td className="muted">{c.last ? timeAgo(c.last.date) : '—'}</td>
                      <td>
                        <div className="row" style={{ gap: 2 }}>
                          <button className="btn ghost sm icon" onClick={() => startCall(c)}><Phone size={13} /></button>
                          <button className="btn ghost sm icon" onClick={() => openModal('email', { leadId: c.leadId, contactId: c.id })}><Mail size={13} /></button>
                          <button className="btn ghost sm icon" onClick={() => { remove('contacts', c.id); toast('Contact deleted') }}><Trash2 size={13} /></button>
                        </div>
                      </td>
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
