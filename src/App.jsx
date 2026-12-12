import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useStore } from './store/store'
import { Sidebar, Topbar, Toasts, ModalHost, NAV, pageOf } from './components/Layout'
import { useReadOnly } from './store/store'
import { CRM_NAME } from './config'
import Login, { NoAccess } from './pages/Login'
import Overview from './pages/Overview'
import Leads from './pages/Leads'
import Pipeline from './pages/Pipeline'
import Calendar from './pages/Calendar'
import Tasks from './pages/Tasks'
import Marketing from './pages/Marketing'
import Revenue from './pages/Revenue'
import Integrations from './pages/Integrations'
import Team from './pages/Team'
import Settings from './pages/Settings'

const PAGES = { dashboard: Overview, leads: Leads, pipeline: Pipeline, calendar: Calendar, tasks: Tasks, marketing: Marketing, revenue: Revenue, integrations: Integrations, team: Team, settings: Settings }

function Splash({ text }) {
  return (
    <div className="splash">
      <motion.div className="brand-logo" style={{ width: 44, height: 44, fontSize: 20, margin: '0 auto' }} animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 1.4 }}>{CRM_NAME[0]}</motion.div>
      <div>{text}</div>
    </div>
  )
}

function Shell() {
  const { canSee } = useStore()
  const loc = useLocation()
  const readOnly = useReadOnly(pageOf(loc.pathname))
  return (
    <div className="app">
      <Sidebar />
      <div className="main">
        <Topbar readOnly={readOnly} />
        <main className="content">
          <Routes>
            {NAV.filter(Boolean).map((n) => {
              const P = PAGES[n.page]
              return <Route key={n.to} path={n.to} element={canSee(n.page) ? <P key={n.to} /> : <Navigate to="/" replace />} />
            })}
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
      <Toasts />
      <ModalHost />
    </div>
  )
}

export default function App() {
  const { phase, error, signOut } = useStore()
  if (phase === 'boot') return <Splash text="Loading…" />
  if (phase === 'loading') return <Splash text="Opening your CRM…" />
  if (phase === 'signedOut') return <><Login /><Toasts /></>
  if (phase === 'setpw') return <Login setPassword />
  if (phase === 'noAccess') return <NoAccess />
  if (phase === 'error') return (
    <div className="auth-wrap"><div className="auth-card card">
      <div className="h1" style={{ fontSize: 24 }}>Something went wrong</div>
      <p className="muted" style={{ margin: '8px 0 18px' }}>{error}</p>
      <div className="row"><button className="btn primary" onClick={() => location.reload()}>Try again</button><button className="btn ghost" onClick={signOut}>Sign out</button></div>
    </div></div>
  )
  return <Shell />
}
