import { NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { LayoutDashboard, Users, KanbanSquare, CalendarDays, CheckSquare, BarChart3, DollarSign, UsersRound, Plug, Settings, LogOut, CheckCircle2, AlertCircle, Eye } from 'lucide-react'
import { useStore, useUi } from '../store/store'
import { ROLES } from '../store/model'
import { CRM_NAME } from '../config'
import { Avatar, Modal, FormModal, spring } from './ui'

export const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, page: 'dashboard' },
  { to: '/leads', label: 'Leads', icon: Users, page: 'leads' },
  { to: '/pipeline', label: 'Pipeline', icon: KanbanSquare, page: 'pipeline' },
  { to: '/calendar', label: 'Calls & Calendar', icon: CalendarDays, page: 'calendar' },
  { to: '/tasks', label: 'Tasks & Follow-ups', icon: CheckSquare, page: 'tasks' },
  { to: '/marketing', label: 'Marketing Analytics', icon: BarChart3, page: 'marketing' },
  { to: '/revenue', label: 'Revenue', icon: DollarSign, page: 'revenue' },
  null,
  { to: '/team', label: 'Team', icon: UsersRound, page: 'team' },
  { to: '/integrations', label: 'Integrations', icon: Plug, page: 'integrations' },
  { to: '/settings', label: 'Settings', icon: Settings, page: 'settings' },
]
export const pageOf = (path) => (NAV.find((n) => n && n.to !== '/' && path.startsWith(n.to)) || NAV[0]).page

export function Sidebar() {
  const { user, canSee, signOut } = useStore()
  const loc = useLocation()
  // Only the pages this role can open, without a divider left dangling at either end.
  const items = NAV.filter((n) => !n || canSee(n.page)).filter((n, i, a) => n || (i > 0 && i < a.length - 1 && a[i - 1]))
  const isActive = (to) => (to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(to))
  const brand = CRM_NAME.split(' ')
  return (
    <aside className="sidebar">
      <div className="brand">
        <motion.div className="brand-logo" whileHover={{ rotate: -8, scale: 1.08 }} transition={spring}>{CRM_NAME[0]}</motion.div>
        <div className="brand-name hide-sm">{brand[0]}<span>{brand.slice(1).join(' ')}</span></div>
      </div>
      <nav style={{ overflowY: 'auto', flex: 1 }}>
        {items.map((n, i) => n ? (
          <NavLink key={n.to} to={n.to} className={'nav-item' + (isActive(n.to) ? ' active' : '')} title={n.label}>
            {isActive(n.to) && (<><motion.div layoutId="nav-bg" className="nav-bg" transition={spring} /><motion.div layoutId="nav-bar" className="nav-bar" transition={spring} /></>)}
            <n.icon size={18} />
            <span className="hide-sm">{n.label}</span>
          </NavLink>
        ) : <div key={'d' + i} className="nav-divider" />)}
      </nav>
      <div className="sidebar-foot">
        <div className="me">
          <Avatar name={user?.name} size={34} />
          <div className="hide-sm" style={{ minWidth: 0, flex: 1 }}>
            <div className="me-name ellipsis">{user?.name}</div>
            <div className="me-role">{ROLES[user?.role]}</div>
          </div>
          <button className="btn ghost icon sm" onClick={signOut} title="Sign out" aria-label="Sign out"><LogOut size={15} /></button>
        </div>
      </div>
    </aside>
  )
}

export function Topbar({ readOnly }) {
  const loc = useLocation()
  const n = NAV.find((x) => x && (x.to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(x.to)))
  return (
    <header className="topbar">
      <div className="crumbs"><span>{CRM_NAME}</span><span>/</span><b>{n?.label}</b></div>
      <div className="topbar-actions">
        <AnimatePresence>
          {readOnly && <motion.span className="tag orange row" style={{ gap: 6 }} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}><Eye size={12} /> View only</motion.span>}
        </AnimatePresence>
      </div>
    </header>
  )
}

export function Toasts() {
  const { toasts } = useUi()
  return (
    <div className="toasts" role="status">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} layout className={'toast ' + t.kind} initial={{ opacity: 0, x: 40, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 40, scale: 0.9 }} transition={spring}>
            <div className="t-icon">{t.kind === 'error' ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}</div>
            <span>{t.msg}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

export function ModalHost() {
  const { modal, closeModal } = useUi()
  const title = modal ? (modal.readOnly ? modal.title.replace(/^Edit\b/, 'View') : modal.title) : ''
  return (
    <Modal open={!!modal} onClose={closeModal} title={title} wide={modal?.wide}>
      {modal && <FormModal key={modal.key || modal.title} spec={modal} onClose={closeModal} />}
    </Modal>
  )
}
