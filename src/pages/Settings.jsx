import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { User, Users, Tag, KanbanSquare, Plug, Database, Plus, Trash2, Mail, Calendar, MessageSquare, Zap, CreditCard, Video, RotateCcw, Download, SlidersHorizontal } from 'lucide-react'
import { useStore, useUi } from '../store/store'
import { Page, Avatar, Toggle, Modal } from '../components/ui'

const SECTIONS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'statuses', label: 'Lead statuses', icon: Tag },
  { id: 'pipeline', label: 'Pipeline stages', icon: KanbanSquare },
  { id: 'fields', label: 'Custom fields', icon: SlidersHorizontal },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'data', label: 'Data', icon: Database },
]

export default function Settings() {
  const [sec, setSec] = useState('profile')
  return (
    <Page>
      <div className="page-head"><div><div className="h1">Settings</div><p>Manage your account, team and CRM configuration.</p></div></div>
      <div className="grid-dash" style={{ gridTemplateColumns: '230px 1fr' }}>
        <div className="card" style={{ padding: 6, alignSelf: 'start' }}>
          {SECTIONS.map((s) => (
            <button key={s.id} className={'nav-item' + (sec === s.id ? ' active' : '')} style={{ width: '100%', margin: 0 }} onClick={() => setSec(s.id)}>
              {sec === s.id && <motion.div layoutId="set-bg" className="nav-bg" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
              <s.icon size={16} /><span>{s.label}</span>
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={sec} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: 0.25 }}>
            {sec === 'profile' && <Profile />}
            {sec === 'team' && <Team />}
            {sec === 'statuses' && <Statuses />}
            {sec === 'pipeline' && <Stages />}
            {sec === 'fields' && <Fields />}
            {sec === 'integrations' && <Integrations />}
            {sec === 'data' && <Data />}
          </motion.div>
        </AnimatePresence>
      </div>
    </Page>
  )
}

function Profile() {
  const { state, set } = useStore()
  const { toast } = useUi()
  const me = state.users.find((u) => u.id === state.me)
  const [f, setF] = useState({ name: me.name, email: me.email, quota: me.quota })
  const save = () => { set('users', state.users.map((u) => (u.id === me.id ? { ...u, ...f, quota: Number(f.quota) } : u))); toast('Profile saved') }
  return (
    <div className="card pad">
      <div className="row" style={{ marginBottom: 22 }}><Avatar name={f.name} color={me.color} size={64} /><div><div className="h2">{f.name}</div><div className="muted">{me.role}</div></div></div>
      <div className="grid-2">
        <div className="field"><label className="label">Full name</label><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div className="field"><label className="label">Email</label><input className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div className="field"><label className="label">Quarterly quota ($)</label><input type="number" className="input" value={f.quota} onChange={(e) => setF({ ...f, quota: e.target.value })} /></div>
        <div className="field"><label className="label">Switch user (demo)</label><select className="select" value={state.me} onChange={(e) => { set('me', e.target.value); toast('Switched user') }}>{state.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
      </div>
      <button className="btn primary" onClick={save}>Save changes</button>
    </div>
  )
}

function Team() {
  const { state, set } = useStore()
  const { toast } = useUi()
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ name: '', email: '', role: 'Sales Rep' })
  const invite = () => {
    if (!f.name || !f.email) return toast('Name and email required', 'error')
    set('users', [...state.users, { id: 'u' + Date.now(), ...f, color: ['#ff6a00', '#ffb020', '#ff8f4d', '#e0553a'][state.users.length % 4], quota: 30000 }])
    setOpen(false); setF({ name: '', email: '', role: 'Sales Rep' }); toast(`Invited ${f.name}`)
  }
  return (
    <div className="card">
      <div className="card-head"><div className="h2">Team members</div><button className="btn sm primary" onClick={() => setOpen(true)}><Plus size={13} /> Invite</button></div>
      <div style={{ padding: 6 }}>
        <AnimatePresence initial={false}>
          {state.users.map((u) => (
            <motion.div key={u.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="palette-item" style={{ cursor: 'default' }}>
              <Avatar name={u.name} color={u.color} size={34} />
              <div className="grow"><div style={{ color: 'var(--text)', fontWeight: 600 }}>{u.name} {u.id === state.me && <span className="tag orange">You</span>}</div><div className="small dim">{u.email}</div></div>
              <select className="select" style={{ width: 140 }} value={u.role} onChange={(e) => set('users', state.users.map((x) => (x.id === u.id ? { ...x, role: e.target.value } : x)))}>{['Admin', 'Sales Rep', 'SDR', 'Manager'].map((r) => <option key={r}>{r}</option>)}</select>
              {u.id !== state.me && <button className="btn ghost sm icon" onClick={() => { set('users', state.users.filter((x) => x.id !== u.id)); toast('Member removed') }}><Trash2 size={13} /></button>}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Invite teammate" footer={<><button className="btn ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn primary" onClick={invite}>Send invite</button></>}>
        <div className="field"><label className="label">Name</label><input autoFocus className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div className="field"><label className="label">Email</label><input className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div className="field"><label className="label">Role</label><select className="select" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{['Admin', 'Sales Rep', 'SDR', 'Manager'].map((r) => <option key={r}>{r}</option>)}</select></div>
      </Modal>
    </div>
  )
}

function ListEditor({ title, items, onChange, render, newItem }) {
  return (
    <div className="card">
      <div className="card-head"><div className="h2">{title}</div><button className="btn sm primary" onClick={() => onChange([...items, newItem()])}><Plus size={13} /> Add</button></div>
      <div className="card-body col" style={{ gap: 8 }}>
        <AnimatePresence initial={false}>
          {items.map((it, i) => (
            <motion.div key={it.id} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }} className="row">
              {render(it, (p) => onChange(items.map((x, j) => (j === i ? { ...x, ...p } : x))))}
              <button className="btn ghost sm icon" onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash2 size={13} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}

function Statuses() {
  const { state, set } = useStore()
  return (
    <ListEditor title="Lead statuses" items={state.leadStatuses} onChange={(v) => set('leadStatuses', v)} newItem={() => ({ id: 'st' + Date.now(), label: 'New status', color: '#ff8f3d' })}
      render={(s, p) => (<>
        <input type="color" value={s.color} onChange={(e) => p({ color: e.target.value })} style={{ width: 34, height: 34, border: 'none', background: 'none', cursor: 'pointer' }} />
        <input className="input grow" value={s.label} onChange={(e) => p({ label: e.target.value })} />
        <span className="small dim" style={{ width: 70 }}>{state.leads.filter((l) => l.status === s.id).length} leads</span>
      </>)} />
  )
}

function Stages() {
  const { state, set } = useStore()
  return (
    <ListEditor title="Pipeline stages" items={state.oppStages} onChange={(v) => set('oppStages', v)} newItem={() => ({ id: 'os' + Date.now(), label: 'New stage', type: 'active', probability: 50 })}
      render={(s, p) => (<>
        <input className="input grow" value={s.label} onChange={(e) => p({ label: e.target.value })} />
        <select className="select" style={{ width: 120 }} value={s.type} onChange={(e) => p({ type: e.target.value })}><option value="active">Active</option><option value="won">Won</option><option value="lost">Lost</option></select>
        <input type="number" className="input" style={{ width: 80 }} value={s.probability} onChange={(e) => p({ probability: Number(e.target.value) })} /><span className="small dim">%</span>
      </>)} />
  )
}

function Fields() {
  const { state, set } = useStore()
  return (
    <ListEditor title="Custom lead fields" items={state.customFields} onChange={(v) => set('customFields', v)} newItem={() => ({ id: 'cf' + Date.now(), name: 'New field', key: 'field_' + Date.now(), type: 'text' })}
      render={(f, p) => (<>
        <input className="input grow" value={f.name} onChange={(e) => p({ name: e.target.value })} />
        <select className="select" style={{ width: 140 }} value={f.type} onChange={(e) => p({ type: e.target.value })}>{['text', 'number', 'date', 'choice', 'user'].map((t) => <option key={t}>{t}</option>)}</select>
      </>)} />
  )
}

const INTS = [
  ['gmail', 'Gmail / Google Workspace', 'Two-way email sync', Mail],
  ['calendar', 'Google Calendar', 'Sync meetings to lead timelines', Calendar],
  ['zoom', 'Zoom', 'Auto-create meeting links', Video],
  ['slack', 'Slack', 'Deal won alerts in channels', MessageSquare],
  ['zapier', 'Zapier', 'Connect 5,000+ apps', Zap],
  ['stripe', 'Stripe', 'Sync payments to customers', CreditCard],
]
function Integrations() {
  const { state, set } = useStore()
  const { toast } = useUi()
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
      {INTS.map(([k, n, d, I], i) => (
        <motion.div key={k} className="card pad hover-lift" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }}>
          <div className="row between"><div className="icon-chip chip-meeting" style={{ width: 40, height: 40 }}><I size={18} /></div><Toggle on={state.integrations[k]} onChange={(v) => { set('integrations', { ...state.integrations, [k]: v }); toast(`${n} ${v ? 'connected' : 'disconnected'}`) }} /></div>
          <div className="h3" style={{ marginTop: 14 }}>{n}</div>
          <div className="small dim">{d}</div>
          <div className="small" style={{ marginTop: 10, color: state.integrations[k] ? 'var(--green)' : 'var(--text-3)' }}>{state.integrations[k] ? '● Connected' : '○ Not connected'}</div>
        </motion.div>
      ))}
    </div>
  )
}

function Data() {
  const { state, reset } = useStore()
  const { toast } = useUi()
  const [confirm, setConfirm] = useState(false)
  const backup = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }))
    a.download = 'purna-crm-backup.json'; a.click(); toast('Backup downloaded')
  }
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="card pad">
        <div className="h2">Your data</div>
        <div className="muted small" style={{ margin: '6px 0 16px' }}>All data is stored locally in your browser.</div>
        <div className="row wrap" style={{ gap: 20 }}>
          {[['Leads', state.leads.length], ['Contacts', state.contacts.length], ['Opportunities', state.opportunities.length], ['Activities', state.activities.length], ['Tasks', state.tasks.length]].map(([l, v]) => <div key={l}><div className="small dim">{l}</div><div style={{ fontWeight: 800, fontSize: 22 }}>{v}</div></div>)}
        </div>
      </div>
      <div className="card pad row between"><div><div className="h3">Export backup</div><div className="small dim">Download everything as JSON.</div></div><button className="btn" onClick={backup}><Download size={14} /> Export</button></div>
      <div className="card pad row between" style={{ borderColor: 'rgba(255,77,77,.25)' }}><div><div className="h3">Reset demo data</div><div className="small dim">Replace all data with the original sample data.</div></div><button className="btn danger" onClick={() => setConfirm(true)}><RotateCcw size={14} /> Reset</button></div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Reset all data?" footer={<><button className="btn ghost" onClick={() => setConfirm(false)}>Cancel</button><button className="btn primary" onClick={() => { reset(); setConfirm(false); toast('Data reset') }}>Yes, reset</button></>}>
        <p className="muted">This will permanently replace everything you've added with fresh demo data. This can't be undone.</p>
      </Modal>
    </div>
  )
}
