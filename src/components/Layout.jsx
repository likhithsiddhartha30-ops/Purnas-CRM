import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  LayoutDashboard, Inbox, Building2, Users, KanbanSquare, CheckSquare, CalendarDays, Workflow, BarChart3, Settings,
  Search, Plus, Bell, Phone, FileText, CheckCircle2, AlertCircle, ArrowRight, UserPlus, DollarSign, Mail,
} from 'lucide-react'
import { useStore, useUi } from '../store/store'
import { Avatar, spring } from './ui'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/inbox', label: 'Inbox', icon: Inbox, badge: 'inbox' },
  { section: 'Sales' },
  { to: '/leads', label: 'Leads', icon: Building2 },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/pipeline', label: 'Opportunities', icon: KanbanSquare },
  { section: 'Workflow' },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare, badge: 'tasks' },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/sequences', label: 'Sequences', icon: Workflow },
  { to: '/templates', label: 'Templates', icon: FileText },
  { section: 'Insights' },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function Sidebar() {
  const { state } = useStore()
  const { setPalette } = useUi()
  const loc = useLocation()
  const me = state.users.find((u) => u.id === state.me)
  const badges = {
    inbox: state.activities.filter((a) => !a.read && a.direction === 'inbound').length,
    tasks: state.tasks.filter((t) => !t.done && new Date(t.due) < new Date(Date.now() + 86400000)).length,
  }
  const isActive = (to) => (to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(to))
  return (
    <aside className="sidebar">
      <div className="brand">
        <motion.div className="brand-logo" whileHover={{ rotate: -8, scale: 1.08 }} transition={spring}>P</motion.div>
        <div className="brand-name hide-sm">Purna<span>CRM</span></div>
      </div>
      <button className="search-btn hide-sm" onClick={() => setPalette(true)}>
        <Search size={15} /> Search… <kbd>Ctrl K</kbd>
      </button>
      <nav style={{ overflowY: 'auto', flex: 1 }}>
        {NAV.map((n, i) =>
          n.section ? (
            <div key={i} className="nav-section hide-sm">{n.section}</div>
          ) : (
            <NavLink key={n.to} to={n.to} className={'nav-item' + (isActive(n.to) ? ' active' : '')}>
              {isActive(n.to) && (
                <>
                  <motion.div layoutId="nav-bg" className="nav-bg" transition={spring} />
                  <motion.div layoutId="nav-bar" className="nav-bar" transition={spring} />
                </>
              )}
              <n.icon size={18} />
              <span className="hide-sm">{n.label}</span>
              <AnimatePresence>
                {n.badge && badges[n.badge] > 0 && (
                  <motion.span className="nav-badge hide-sm" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring} key={badges[n.badge]}>
                    {badges[n.badge]}
                  </motion.span>
                )}
              </AnimatePresence>
            </NavLink>
          )
        )}
      </nav>
      <div className="sidebar-foot">
        <NavLink to="/settings" className="me">
          <Avatar name={me?.name} color={me?.color} size={34} />
          <div className="hide-sm">
            <div className="me-name">{me?.name}</div>
            <div className="me-role">{me?.role}</div>
          </div>
        </NavLink>
      </div>
    </aside>
  )
}

const TITLES = { '': 'Dashboard', inbox: 'Inbox', leads: 'Leads', contacts: 'Contacts', pipeline: 'Opportunities', tasks: 'Tasks', calendar: 'Calendar', sequences: 'Sequences', templates: 'Templates', reports: 'Reports', settings: 'Settings' }

export function Topbar() {
  const loc = useLocation()
  const { state } = useStore()
  const { openModal, setPalette } = useUi()
  const [menu, setMenu] = useState(false)
  const [notif, setNotif] = useState(false)
  const parts = loc.pathname.split('/').filter(Boolean)
  const title = TITLES[parts[0] || '']
  let sub = null
  if (parts[0] === 'leads' && parts[1]) sub = state.leads.find((l) => l.id === parts[1])?.name
  const unread = state.activities.filter((a) => !a.read && a.direction === 'inbound').slice(0, 6)

  return (
    <header className="topbar">
      <div className="crumbs">
        <span>Purna CRM</span><span>/</span>
        <b style={sub ? { color: 'var(--text-3)', fontWeight: 500 } : null}>{title}</b>
        {sub && (<><span>/</span><b>{sub}</b></>)}
      </div>
      <div className="topbar-actions">
        <button className="btn ghost icon" onClick={() => setPalette(true)} title="Search (Ctrl+K)"><Search size={17} /></button>
        <div style={{ position: 'relative' }}>
          <button className="btn ghost icon" onClick={() => setNotif((v) => !v)} style={{ position: 'relative' }}>
            <Bell size={17} />
            {unread.length > 0 && <span style={{ position: 'absolute', top: 6, right: 7, width: 7, height: 7, borderRadius: 9, background: 'var(--orange)', boxShadow: '0 0 8px var(--orange)' }} />}
          </button>
          <Dropdown open={notif} onClose={() => setNotif(false)} width={340}>
            <div style={{ padding: '10px 12px', fontWeight: 700 }}>Notifications</div>
            {unread.length === 0 && <div className="dim small" style={{ padding: 12 }}>You're all caught up 🎉</div>}
            {unread.map((a) => {
              const lead = state.leads.find((l) => l.id === a.leadId)
              return (
                <NavLink key={a.id} to={`/leads/${a.leadId}`} onClick={() => setNotif(false)} className="palette-item" style={{ alignItems: 'flex-start' }}>
                  {a.type === 'sms' ? <Phone size={15} /> : <Mail size={15} />}
                  <div className="grow">
                    <div style={{ color: 'var(--text)', fontWeight: 600 }} className="ellipsis">{lead?.name}</div>
                    <div className="small dim ellipsis">{a.subject || a.body}</div>
                  </div>
                </NavLink>
              )
            })}
          </Dropdown>
        </div>
        <div style={{ position: 'relative' }}>
          <motion.button className="btn primary" whileTap={{ scale: 0.95 }} onClick={() => setMenu((v) => !v)}>
            <motion.span animate={{ rotate: menu ? 45 : 0 }} transition={spring} style={{ display: 'flex' }}><Plus size={16} /></motion.span>New
          </motion.button>
          <Dropdown open={menu} onClose={() => setMenu(false)} width={220}>
            {[
              ['Lead', Building2, 'lead'], ['Contact', UserPlus, 'contact'], ['Opportunity', DollarSign, 'opportunity'],
              ['Task', CheckSquare, 'task'], ['Meeting', CalendarDays, 'meeting'], ['Email', Mail, 'email'],
            ].map(([l, I, k]) => (
              <button key={k} className="palette-item" style={{ width: '100%' }} onClick={() => { setMenu(false); openModal(k) }}>
                <I size={15} /> New {l}
              </button>
            ))}
          </Dropdown>
        </div>
      </div>
    </header>
  )
}

export function Dropdown({ open, onClose, children, width = 240, align = 'right' }) {
  const ref = useRef()
  useEffect(() => {
    if (!open) return
    const h = (e) => ref.current && !ref.current.contains(e.target) && onClose()
    setTimeout(() => window.addEventListener('mousedown', h), 0)
    return () => window.removeEventListener('mousedown', h)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: -6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.97 }}
          transition={{ duration: 0.18 }}
          style={{ position: 'absolute', top: 'calc(100% + 8px)', [align]: 0, width, zIndex: 30, background: '#121212', border: '1px solid var(--line-2)', borderRadius: 14, padding: 6, boxShadow: '0 30px 60px -10px rgba(0,0,0,.9)', transformOrigin: 'top ' + align, maxHeight: 420, overflowY: 'auto' }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Toasts() {
  const { toasts } = useUi()
  return (
    <div className="toasts">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} layout className={'toast ' + t.kind} initial={{ opacity: 0, x: 40, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 40, scale: 0.9 }} transition={spring}>
            <div className="t-icon">{t.kind === 'error' ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}</div>
            {t.msg}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

export function CommandPalette() {
  const { state } = useStore()
  const { palette, setPalette, openModal } = useUi()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    const h = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((v) => !v) }
      if (e.key === 'Escape') setPalette(false)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [setPalette])
  useEffect(() => { if (palette) { setQ(''); setIdx(0) } }, [palette])

  const results = useMemo(() => {
    const s = q.toLowerCase().trim()
    const out = []
    const pages = NAV.filter((n) => n.to).map((n) => ({ group: 'Go to', label: n.label, icon: n.icon, run: () => nav(n.to) }))
    const actions = [
      { group: 'Actions', label: 'Create new lead', icon: Building2, run: () => openModal('lead') },
      { group: 'Actions', label: 'Create opportunity', icon: DollarSign, run: () => openModal('opportunity') },
      { group: 'Actions', label: 'Create task', icon: CheckSquare, run: () => openModal('task') },
      { group: 'Actions', label: 'Compose email', icon: Mail, run: () => openModal('email') },
      { group: 'Actions', label: 'Schedule meeting', icon: CalendarDays, run: () => openModal('meeting') },
    ]
    const leads = state.leads.map((l) => ({ group: 'Leads', label: l.name, sub: l.url, icon: Building2, run: () => nav(`/leads/${l.id}`) }))
    const contacts = state.contacts.map((c) => ({ group: 'Contacts', label: c.name, sub: c.email, icon: Users, run: () => nav(`/leads/${c.leadId}`) }))
    const all = [...actions, ...pages, ...leads, ...contacts]
    const f = s ? all.filter((r) => (r.label + ' ' + (r.sub || '')).toLowerCase().includes(s)) : [...actions, ...pages]
    out.push(...f.slice(0, 40))
    return out
  }, [q, state, nav, openModal])

  const run = (r) => { setPalette(false); r.run() }
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(i + 1, results.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)) }
    if (e.key === 'Enter' && results[idx]) run(results[idx])
  }

  let lastGroup = null
  return (
    <AnimatePresence>
      {palette && (
        <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={() => setPalette(false)}>
          <motion.div className="palette" initial={{ opacity: 0, scale: 0.95, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: -6 }} transition={spring} onMouseDown={(e) => e.stopPropagation()}>
            <div className="palette-input">
              <Search size={18} color="var(--orange)" />
              <input autoFocus placeholder="Search leads, contacts, pages, or actions…" value={q} onChange={(e) => { setQ(e.target.value); setIdx(0) }} onKeyDown={onKey} />
              <span className="kbd">ESC</span>
            </div>
            <div className="palette-list">
              {results.length === 0 && <div className="dim" style={{ padding: 20, textAlign: 'center' }}>No results for “{q}”</div>}
              {results.map((r, i) => {
                const header = r.group !== lastGroup ? <div className="palette-group">{r.group}</div> : null
                lastGroup = r.group
                return (
                  <div key={r.group + r.label + i}>
                    {header}
                    <div className={'palette-item' + (i === idx ? ' on' : '')} onMouseEnter={() => setIdx(i)} onClick={() => run(r)}>
                      <r.icon size={16} />
                      <div className="grow ellipsis"><span style={{ color: 'var(--text)' }}>{r.label}</span>{r.sub && <span className="dim small"> · {r.sub}</span>}</div>
                      {i === idx && <ArrowRight size={14} />}
                    </div>
                  </div>
                )
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
