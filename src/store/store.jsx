import { createContext, useContext, useEffect, useMemo, useReducer, useCallback, useState } from 'react'
import { buildSeed, uid } from './seed'

const KEY = 'purna-crm-v3'
const Ctx = createContext(null)
const UiCtx = createContext(null)

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw)
      if (s.version === 3) return s
    }
  } catch {}
  return buildSeed()
}

function reducer(state, a) {
  switch (a.type) {
    case 'add':
      return { ...state, [a.coll]: [a.item, ...state[a.coll]] }
    case 'update':
      return { ...state, [a.coll]: state[a.coll].map((x) => (x.id === a.id ? { ...x, ...a.patch } : x)) }
    case 'updateMany':
      return { ...state, [a.coll]: state[a.coll].map((x) => (a.ids.includes(x.id) ? { ...x, ...a.patch } : x)) }
    case 'remove':
      return { ...state, [a.coll]: state[a.coll].filter((x) => x.id !== a.id) }
    case 'removeMany':
      return { ...state, [a.coll]: state[a.coll].filter((x) => !a.ids.includes(x.id)) }
    case 'removeLead': {
      const ids = a.ids
      const keep = (x) => !ids.includes(x.leadId)
      return {
        ...state,
        leads: state.leads.filter((l) => !ids.includes(l.id)),
        contacts: state.contacts.filter(keep),
        opportunities: state.opportunities.filter(keep),
        activities: state.activities.filter(keep),
        tasks: state.tasks.filter(keep),
      }
    }
    case 'set':
      return { ...state, [a.key]: a.value }
    case 'reset':
      return buildSeed()
    default:
      return state
  }
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, load)
  const [toasts, setToasts] = useState([])
  const [modal, setModal] = useState(null) // {kind, props}
  const [call, setCall] = useState(null) // active call {contact, lead}
  const [palette, setPalette] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => localStorage.setItem(KEY, JSON.stringify(state)), 200)
    return () => clearTimeout(t)
  }, [state])

  const toast = useCallback((msg, kind = 'success') => {
    const id = uid()
    setToasts((t) => [...t, { id, msg, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const actions = useMemo(() => ({
    add: (coll, item) => { const it = { id: uid(), createdAt: new Date().toISOString(), ...item }; dispatch({ type: 'add', coll, item: it }); return it },
    update: (coll, id, patch) => dispatch({ type: 'update', coll, id, patch }),
    updateMany: (coll, ids, patch) => dispatch({ type: 'updateMany', coll, ids, patch }),
    remove: (coll, id) => dispatch({ type: 'remove', coll, id }),
    removeMany: (coll, ids) => dispatch({ type: 'removeMany', coll, ids }),
    removeLeads: (ids) => dispatch({ type: 'removeLead', ids }),
    set: (key, value) => dispatch({ type: 'set', key, value }),
    reset: () => dispatch({ type: 'reset' }),
  }), [])

  const ui = useMemo(() => ({ toasts, toast, modal, openModal: (kind, props = {}) => setModal({ kind, props }), closeModal: () => setModal(null), call, setCall, palette, setPalette }), [toasts, toast, modal, call, palette])

  return (
    <Ctx.Provider value={{ state, ...actions }}>
      <UiCtx.Provider value={ui}>{children}</UiCtx.Provider>
    </Ctx.Provider>
  )
}

export const useStore = () => useContext(Ctx)
export const useUi = () => useContext(UiCtx)

// ---------- helpers ----------
export const money = (n, compact = false) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0, notation: compact && Math.abs(n) >= 10000 ? 'compact' : 'standard' }).format(n || 0)

export const annualized = (o) => (o.period === 'monthly' ? o.value * 12 : o.value)

export const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()

export function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime()
  const abs = Math.abs(diff)
  const m = Math.round(abs / 60000)
  const fut = diff < 0
  let s
  if (m < 1) s = 'just now'
  else if (m < 60) s = `${m}m`
  else if (m < 1440) s = `${Math.round(m / 60)}h`
  else if (m < 43200) s = `${Math.round(m / 1440)}d`
  else s = `${Math.round(m / 43200)}mo`
  if (s === 'just now') return s
  return fut ? `in ${s}` : `${s} ago`
}

export const fmtDate = (iso, opts = { month: 'short', day: 'numeric' }) => new Date(iso).toLocaleDateString('en-US', opts)
export const fmtTime = (iso) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
export const fmtDur = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export const sameDay = (a, b) => {
  const x = new Date(a), y = new Date(b)
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate()
}

export function fillTemplate(text = '', { lead, contact, user }) {
  return text
    .replace(/{{\s*lead\.name\s*}}/g, lead?.name || '')
    .replace(/{{\s*contact\.first_name\s*}}/g, contact?.name?.split(' ')[0] || 'there')
    .replace(/{{\s*contact\.name\s*}}/g, contact?.name || '')
    .replace(/{{\s*user\.first_name\s*}}/g, user?.name?.split(' ')[0] || '')
}
