import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowUp, ArrowDown, X, Plus, Trash2 } from 'lucide-react'
import { sb, useStore, useUi, useCrm } from '../store/store'
import { STAGE_TYPES, PALETTE, NAMED_COLORS, seed, uid } from '../store/model'
import { Page, PageHead, Modal, TypeBadge } from '../components/ui'

/* An editable list of names. Each row remembers the name it started with, so on save
   renamed entries carry their records along and removed ones move to the first entry. */
function ListEditor({ kind, min, noun, collection, typed, onSaved }) {
  const { db, mutate } = useStore()
  const { colorOf, stageType } = useCrm()
  const fresh = () => db[kind].map((name) => ({ key: uid(), orig: name, name, color: colorOf(kind, name), type: typed ? stageType(name) : null }))
  const [rows, setRows] = useState(fresh)
  const [newName, setNewName] = useState('')
  const [newType, setNewType] = useState('Active')
  const [msg, setMsg] = useState(null)
  const say = (text, bad) => setMsg({ text, bad })
  const patch = (i, p) => setRows(rows.map((r, j) => (j === i ? { ...r, ...p } : r)))
  const move = (i, dir) => { const next = [...rows]; [next[i], next[i + dir]] = [next[i + dir], next[i]]; setRows(next) }
  const nextColor = () => { const used = new Set(rows.map((r) => r.color)); return PALETTE.find((c) => !used.has(c)) || PALETTE[rows.length % PALETTE.length] }
  const add = () => {
    const name = newName.trim()
    if (!name) return say(`Type a name for the new ${noun}.`, true)
    if (rows.some((r) => r.name.trim().toLowerCase() === name.toLowerCase())) return say('That name is already in the list.', true)
    setRows([...rows, { key: uid(), orig: null, name, color: NAMED_COLORS[name] || nextColor(), type: typed ? newType : null }])
    setNewName(''); say('Added — press Save to keep it.')
  }
  const save = () => {
    const names = rows.map((r) => r.name.trim())
    if (names.some((n) => !n)) return say('Every name needs some text.', true)
    if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) return say('Names must be different from each other.', true)
    const rename = Object.fromEntries(rows.filter((r) => r.orig).map((r) => [r.orig, r.name.trim()]))
    mutate((d) => {
      collection.forEach(([coll, key]) => d[coll].forEach((rec) => { rec[key] = rename[rec[key]] ?? names[0] }))
      d[kind] = names
      d.colors[kind] = Object.fromEntries(rows.map((r) => [r.name.trim(), r.color]))
      if (typed) d.stageTypes = Object.fromEntries(rows.map((r) => [r.name.trim(), r.type]))
      onSaved?.(d, rename)
    }, onSaved?.log)
    setRows(names.map((name, i) => ({ ...rows[i], orig: name, name })))
    say('Saved.')
  }

  return (
    <div>
      <div className="row" style={{ marginBottom: 12 }}>
        <input className="input" placeholder={noun[0].toUpperCase() + noun.slice(1) + ' name'} value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} aria-label={`New ${noun} name`} />
        {typed && <select className="select" style={{ width: 120 }} value={newType} onChange={(e) => setNewType(e.target.value)} aria-label="New status type">{STAGE_TYPES.map((t) => <option key={t}>{t}</option>)}</select>}
        <button type="button" className="btn" onClick={add}><Plus size={13} /> Add</button>
      </div>
      <div className="edit-list">
        <AnimatePresence initial={false}>
          {rows.map((r, i) => (
            <motion.div key={r.key} layout transition={{ type: 'spring', stiffness: 420, damping: 34 }} className="edit-row" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }}>
              <span className="edit-num">{i + 1}</span>
              <input type="color" className="swatch" value={r.color} onChange={(e) => patch(i, { color: e.target.value })} aria-label={`${noun} ${i + 1} colour`} title="Change colour" />
              <input className="input" value={r.name} onChange={(e) => patch(i, { name: e.target.value })} aria-label={`${noun} ${i + 1} name`} />
              {typed && <select className={'select type-select t-' + r.type} style={{ width: 110 }} value={r.type} onChange={(e) => patch(i, { type: e.target.value })} aria-label={`${noun} ${i + 1} type`}>{STAGE_TYPES.map((t) => <option key={t}>{t}</option>)}</select>}
              <button type="button" className="btn ghost sm icon" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp size={13} /></button>
              <button type="button" className="btn ghost sm icon" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown size={13} /></button>
              <button type="button" className="btn ghost sm icon danger" disabled={rows.length <= min} onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label="Remove"><X size={13} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <div className="row" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
        <AnimatePresence mode="wait">{msg && <motion.span key={msg.text} className="small" style={{ color: msg.bad ? 'var(--red)' : 'var(--green)', marginRight: 'auto' }} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} aria-live="polite">{msg.text}</motion.span>}</AnimatePresence>
        <button type="button" className="btn primary" onClick={save}>Save {noun === "status" ? "statuses" : noun + "s"}</button>
      </div>
    </div>
  )
}

// Saved smart views filter by name, so renamed or removed entries are carried into them too.
const syncViews = (key, kind) => (d, rename) => d.views.forEach((v) => {
  v.filters[key] = (v.filters[key] || []).map((n) => rename[n] ?? n).filter((n) => d[kind].includes(n))
})

export default function Settings() {
  const { user, can, mutate } = useStore()
  const { toast } = useUi()
  const admin = can('workspace')
  const [f, setF] = useState({ name: user.name, current: '', newpw: '' })
  const [pmsg, setPmsg] = useState(null)
  const [resetOpen, setResetOpen] = useState(false)

  const saveProfile = async (e) => {
    e.preventDefault()
    const say = (text, bad) => setPmsg({ text, bad })
    if (!f.name.trim()) return say('Name is required.', true)
    const changes = { data: { name: f.name.trim() } }
    if (f.newpw) {
      if (f.newpw.length < 6) return say('New password needs at least 6 characters.', true)
      const { error } = await sb.auth.signInWithPassword({ email: user.email, password: f.current })
      if (error) return say('Current password is incorrect.', true)
      changes.password = f.newpw
    }
    const { error } = await sb.auth.updateUser(changes)
    if (error) return say(error.message, true)
    setF({ ...f, current: '', newpw: '' })
    say('Profile saved.')
  }
  const reset = () => {
    const { contacts, deals, tasks, calls, campaigns, activity } = seed()
    mutate((d) => Object.assign(d, { contacts, deals, tasks, calls, campaigns, activity }))
    setResetOpen(false); toast('All records deleted.')
  }

  const statusesSaved = Object.assign((d, r) => syncViews('statuses', 'statuses')(d, r), { log: 'Lead stages updated' })
  const sourcesSaved = Object.assign((d, r) => syncViews('sources', 'sources')(d, r), { log: 'Lead sources updated' })
  const stagesSaved = Object.assign(() => {}, { log: 'Pipeline statuses updated' })
  const card = (i) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0, transition: { delay: i * 0.06 } } })

  return (
    <Page>
      <PageHead eyebrow="Settings" title="Make it" glow="your own" />
      <div className="settings-grid">
        {admin && (<>
          <motion.div className="card pad" {...card(0)}>
            <div className="h2">Opportunity pipeline &amp; statuses</div>
            <p className="small muted" style={{ margin: '6px 0 14px' }}>The columns on your Pipeline board, in order. Mark each one <TypeBadge type="Active" /> <TypeBadge type="Won" /> (counts as revenue) or <TypeBadge type="Lost" />. Click a colour square to change it. Deals in a removed status move to the first one.</p>
            <ListEditor kind="stages" min={2} noun="status" typed collection={[['deals', 'stage']]} onSaved={stagesSaved} />
          </motion.div>
          <motion.div className="card pad" {...card(1)}>
            <div className="h2">Lead stages</div>
            <p className="small muted" style={{ margin: '6px 0 14px' }}>The stages each lead can be in, each with its own colour. Leads in a removed stage move to the first one.</p>
            <ListEditor kind="statuses" min={1} noun="lead stage" collection={[['contacts', 'status']]} onSaved={statusesSaved} />
          </motion.div>
          <motion.div className="card pad" {...card(2)}>
            <div className="h2">Lead sources</div>
            <p className="small muted" style={{ margin: '6px 0 14px' }}>Where leads come from, each with its own colour — used on Leads and in Marketing Analytics.</p>
            <ListEditor kind="sources" min={1} noun="source" collection={[['contacts', 'source'], ['campaigns', 'channel']]} onSaved={sourcesSaved} />
          </motion.div>
        </>)}

        <motion.form className="card pad" onSubmit={saveProfile} noValidate {...card(3)}>
          <div className="h2" style={{ marginBottom: 14 }}>Login details</div>
          <div className="form-grid">
            <div className="field full"><label className="label" htmlFor="p-name">Name</label><input id="p-name" className="input" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            <div className="field full"><label className="label" htmlFor="p-email">Email (used to sign in · changed on the Team page)</label><input id="p-email" className="input" value={user.email} readOnly /></div>
            <div className="field"><label className="label" htmlFor="p-current">Current password</label><input id="p-current" className="input" type="password" autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} /></div>
            <div className="field"><label className="label" htmlFor="p-new">New password</label><input id="p-new" className="input" type="password" autoComplete="new-password" value={f.newpw} onChange={(e) => setF({ ...f, newpw: e.target.value })} /></div>
          </div>
          <p className="small dim">Leave the password fields empty to keep your current password.</p>
          <div className="row" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
            {pmsg && <span className="small" style={{ color: pmsg.bad ? 'var(--red)' : 'var(--green)', marginRight: 'auto' }} aria-live="polite">{pmsg.text}</span>}
            <button className="btn primary" type="submit">Save login details</button>
          </div>
        </motion.form>

        {admin && (
          <motion.div className="card pad" style={{ borderColor: 'rgba(255,77,77,.25)' }} {...card(4)}>
            <div className="h2">Start fresh</div>
            <p className="small muted" style={{ margin: '6px 0 14px' }}>Delete every lead, deal, call, task, campaign and activity entry. Your stages, sources and logins stay as they are.</p>
            <button className="btn danger" type="button" onClick={() => setResetOpen(true)}><Trash2 size={14} /> Delete all records</button>
          </motion.div>
        )}
      </div>

      <Modal open={resetOpen} onClose={() => setResetOpen(false)} title="Delete all records?" footer={<><button className="btn ghost" onClick={() => setResetOpen(false)}>Cancel</button><button className="btn danger" onClick={reset}>Yes, delete everything</button></>}>
        <div className="modal-body"><p className="muted">Every lead, deal, call, task, campaign and activity entry will be deleted for the whole team. Stages, sources and logins stay. This can't be undone.</p></div>
      </Modal>
    </Page>
  )
}
