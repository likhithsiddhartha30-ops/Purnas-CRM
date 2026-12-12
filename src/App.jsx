import { Routes, Route, useLocation } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
const PageSwitch = ({ children }) => children
import { useEffect, useRef } from 'react'
import { Sidebar, Topbar, Toasts, CommandPalette } from './components/Layout'
import { ModalHost, Dialer } from './components/Modals'
import Dashboard from './pages/Dashboard'
import Inbox from './pages/Inbox'
import Leads from './pages/Leads'
import LeadDetail from './pages/LeadDetail'
import Contacts from './pages/Contacts'
import Pipeline from './pages/Pipeline'
import Tasks from './pages/Tasks'
import Calendar from './pages/Calendar'
import Sequences from './pages/Sequences'
import Templates from './pages/Templates'
import Reports from './pages/Reports'
import Settings from './pages/Settings'

export default function App() {
  const loc = useLocation()
  const scroller = useRef()
  useEffect(() => { scroller.current?.scrollTo({ top: 0 }) }, [loc.pathname])
  const key = loc.pathname.split('/').slice(0, 3).join('/')
  return (
    <MotionConfig reducedMotion="user">
      <div className="app">
        <Sidebar />
        <div className="main">
          <Topbar />
          <div className="content" ref={scroller}>
            <PageSwitch>
              <Routes location={loc} key={key}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/inbox" element={<Inbox />} />
                <Route path="/leads" element={<Leads />} />
                <Route path="/leads/:id" element={<LeadDetail />} />
                <Route path="/contacts" element={<Contacts />} />
                <Route path="/pipeline" element={<Pipeline />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/calendar" element={<Calendar />} />
                <Route path="/sequences" element={<Sequences />} />
                <Route path="/sequences/:id" element={<Sequences />} />
                <Route path="/templates" element={<Templates />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Dashboard />} />
              </Routes>
            </PageSwitch>
          </div>
        </div>
        <ModalHost />
        <Dialer />
        <CommandPalette />
        <Toasts />
      </div>
    </MotionConfig>
  )
}
