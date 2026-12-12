import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Copy } from 'lucide-react'
import { sb, useStore, useUi } from '../store/store'
import { ROLES, ago, validEmail } from '../store/model'
import { Page, PageHead, Person, Empty } from '../components/ui'

/* The team list lives in Supabase (members). Adding someone lets them create an account with that
   email from the sign-in page, and their role decides what they see. */
export default function Team() {
  const { user } = useStore()
  const { openModal, toast } = useUi()
  const [people, setPeople] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const link = new URL('/login#setup', location.origin).href

  const load = useCallback(async () => {
    const { data, error } = await sb.rpc('team_members')
    if (error) return toast(error.message, 'error')
    setPeople(data)
  }, [toast])
  useEffect(() => { load() }, [load])

  const copy = async () => { try { await navigator.clipboard.writeText(link); toast('Sign-up link copied.') } catch { toast('Select the link and press Ctrl+C to copy it.', 'error') } }
  const add = () => openModal({
    title: 'Add a person', key: 'add-person', saveLabel: 'Add to team',
    fields: [
      { name: 'email', label: 'Email', type: 'email', required: true, full: true },
      { name: 'name', label: 'Name', full: true },
      { name: 'role', label: 'Role', type: 'select', options: Object.entries(ROLES), default: 'setter', full: true },
    ],
    onSave: ({ email, name, role }) => {
      email = email.toLowerCase()
      if (!validEmail(email)) { toast("That email doesn't look right.", 'error'); return false }
      sb.from('members').insert({ email, name, role }).then(({ error }) => {
        if (error) return toast(error.code === '23505' ? 'That email is already on the team.' : error.message, 'error')
        toast(`Added ${email} as ${ROLES[role]}. Send them the sign-up link.`)
        load()
      })
    },
  })
  const setRole = async (email, role) => {
    const { error } = await sb.from('members').update({ role }).eq('email', email)
    if (error) { toast(error.message, 'error'); return load() }
    toast(`${email} is now ${ROLES[role]}.`); load()
  }
  const remove = async (email) => {
    setConfirm(null)
    const { error } = await sb.from('members').delete().eq('email', email)
    if (error) return toast(error.message, 'error')
    toast(`Removed ${email}.`); load()
  }

  return (
    <Page>
      <PageHead eyebrow={`Team · ${people ? `${people.length} ${people.length === 1 ? 'person' : 'people'}` : '…'}`} title="Who's" glow="on board">
        <button className="btn primary" onClick={add}><Plus size={15} /> Add person</button>
      </PageHead>

      <motion.div className="card pad" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="h2">Sign-up link</div>
        <p className="small muted" style={{ margin: '6px 0 12px' }}>Only people on this list can create an account. Add them, then send them this link: they choose a password using the same email.</p>
        <div className="row"><input className="input" readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Sign-up link" /><button className="btn" onClick={copy}><Copy size={14} /> Copy link</button></div>
      </motion.div>

      <motion.div className="card" style={{ marginTop: 18 }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.08 } }}>
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Person</th><th>Role</th><th>Status</th><th>Last sign-in</th><th /></tr></thead>
          <tbody>
            <AnimatePresence initial={false}>
              {(people || []).map((p) => {
                const me = p.email === user.email.toLowerCase()
                return (
                  <motion.tr key={p.email} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -20 }} style={{ cursor: 'default' }}>
                    <td><Person name={p.name || p.email.split('@')[0]} meta={p.email + (me ? ' (you)' : '')} /></td>
                    <td>{me ? <span className="tag orange">{ROLES[p.role]}</span> : (
                      <select className="select" style={{ width: 150 }} value={p.role} onChange={(e) => setRole(p.email, e.target.value)} aria-label={`Role for ${p.email}`}>
                        {Object.entries(ROLES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>)}
                    </td>
                    <td>{p.joined ? <span className="tag green">Joined</span> : <span className="tag">Not set up yet</span>}</td>
                    <td className="muted">{p.last_sign_in ? ago(Date.parse(p.last_sign_in)) : '—'}</td>
                    <td className="num">{!me && (confirm === p.email
                      ? <span className="row" style={{ justifyContent: 'flex-end', gap: 6 }}><button className="btn sm danger" onClick={() => remove(p.email)}>Remove</button><button className="btn sm ghost" onClick={() => setConfirm(null)}>Keep</button></span>
                      : <button className="btn sm ghost danger" onClick={() => setConfirm(p.email)}>Remove</button>)}</td>
                  </motion.tr>
                )
              })}
            </AnimatePresence>
          </tbody>
        </table>
        {people && !people.length && <Empty title="No one on the team yet." />}
        {!people && <div className="shimmer" style={{ height: 120, margin: 16, borderRadius: 12 }} />}
        </div>
        {confirm && <p className="small muted" style={{ padding: '0 20px 14px' }}>Removing {confirm} stops them opening the CRM. Their leads, deals and notes stay.</p>}
      </motion.div>

      <motion.div className="card" style={{ marginTop: 18 }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.16 } }}>
        <div className="card-head"><div className="h2">What each role can do</div></div>
        <div className="list">
          {[
            ['Admin', 'Everything, including this page, Settings and Integrations.'],
            ['Setter', 'Leads, Calls & Calendar and Tasks. Adds and edits leads, calls and tasks.'],
            ['Closer', 'Leads, Pipeline, Calls & Calendar, Tasks and Revenue. Edits leads, deals, calls and tasks.'],
            ['Media buyer', 'Marketing Analytics, where they manage campaigns, and Leads (view only).'],
            ['Client', 'A view-only results dashboard: Overview, Pipeline, Revenue and Marketing. Sees lead names, never emails or phone numbers.'],
          ].map(([r, d]) => <div key={r} className="list-item"><span className="tag orange" style={{ width: 96, justifyContent: 'center' }}>{r}</span><div className="grow muted">{d}</div></div>)}
        </div>
      </motion.div>
    </Page>
  )
}
