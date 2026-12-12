import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_KEY } from '../config'
import {
  TABLES, TABLE_ORDER, SETTINGS, snake, toRow, fromRow, settingsRow, snapshot, normalize, seed, uid,
  ACTIVITY_MAX, PAGE_ROLES, WRITE_ROLES, PAGE_TABLE,
} from './model'

// Invite and password-reset emails land with the session in the URL hash; read it before supabase-js clears it.
export const LINK = new URLSearchParams(location.hash.slice(1))
export const linkState = { setPassword: ['invite', 'recovery'].includes(LINK.get('type')), invited: LINK.get('type') === 'invite' }
export const sb = createClient(SUPABASE_URL, SUPABASE_KEY)

const Ctx = createContext(null)
const UiCtx = createContext(null)

const toUser = (u, member) => ({ id: u.id, email: u.email, role: member?.role || null, name: u.user_metadata?.name || member?.name || u.email.split('@')[0] })

export function StoreProvider({ children }) {
  const [phase, setPhase] = useState('boot') // boot | signedOut | setpw | noAccess | loading | ready | error
  const [error, setError] = useState('')
  const [user, setUser] = useState(null)
  const [session, setSession] = useState(null)
  const [db, setDb] = useState(null)
  const dbRef = useRef(null)
  const synced = useRef(null)
  const saving = useRef(Promise.resolve())
  const unsaved = useRef(0)
  const userRef = useRef(null)

  // ---------- toasts & modal ----------
  const [toasts, setToasts] = useState([])
  const [modal, setModal] = useState(null)
  const toast = useCallback((msg, kind = 'success') => {
    const id = uid()
    setToasts((t) => [...t, { id, msg, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 6000 : 3200)
  }, [])

  const can = useCallback((table) => !!WRITE_ROLES[table]?.includes(userRef.current?.role), [])
  const canSee = useCallback((page) => !!PAGE_ROLES[page]?.includes(userRef.current?.role), [])

  // ---------- saving: send only what changed since the last sync ----------
  const flush = useCallback(async () => {
    const cur = dbRef.current
    const now = snapshot(cur), prev = synced.current, tables = Object.keys(TABLES), blocked = new Set()
    const check = async (q) => { const { error } = await q; if (error) throw error }
    for (const t of tables) {
      const rows = [...now[t]].filter(([id, json]) => prev[t].get(id) !== json).map(([, json]) => JSON.parse(json))
      if (!rows.length) continue
      if (can(t)) await check(sb.from(t).upsert(rows)); else blocked.add(t)
    }
    if (now.settings !== prev.settings) {
      if (can('workspace')) await check(sb.from('workspace').upsert(settingsRow(cur))); else blocked.add('settings')
    }
    for (const t of [...tables].reverse()) {
      const gone = [...prev[t].keys()].filter((id) => !now[t].has(id))
      if (!gone.length) continue
      if (can(t)) await check(sb.from(t).delete().in('id', gone)); else blocked.add(t)
    }
    synced.current = now
    if (blocked.size) toast(`View only: your role can't change ${[...blocked].join(', ')}, so those edits weren't saved.`, 'error')
  }, [can, toast])

  const save = useCallback(() => {
    unsaved.current++
    saving.current = saving.current.then(flush).catch((e) => { console.error(e); toast("Couldn't save to Supabase: " + e.message, 'error') }).finally(() => unsaved.current--)
    return saving.current
  }, [flush, toast])

  useEffect(() => {
    const h = (e) => { if (unsaved.current) { e.preventDefault(); e.returnValue = '' } }
    addEventListener('beforeunload', h)
    return () => removeEventListener('beforeunload', h)
  }, [])

  // Change the CRM: fn edits a copy, the screen updates at once and the change is saved in the background.
  const mutate = useCallback((fn, logText) => {
    const next = structuredClone(dbRef.current)
    fn(next)
    if (logText) next.activity = [{ id: uid(), text: logText, at: Date.now() }, ...next.activity].slice(0, ACTIVITY_MAX)
    dbRef.current = next
    setDb(next)
    return save()
  }, [save])

  // ---------- loading ----------
  const fetchAll = async (table, role) => {
    const out = []
    for (let from = 0; ; from += 1000) {
      const source = table === 'contacts' && role === 'client' ? 'contact_names' : table
      const { data, error } = await sb.from(source).select('*').order(TABLE_ORDER[table]).range(from, from + 999)
      if (error) throw error
      out.push(...data)
      if (data.length < 1000) return out
    }
  }
  const loadDb = useCallback(async (role) => {
    const tables = Object.keys(TABLES)
    const [settings, ...lists] = await Promise.all([sb.from('workspace').select('*').maybeSingle(), ...tables.map((t) => fetchAll(t, role))])
    if (settings.error) throw settings.error
    const data = settings.data ? Object.fromEntries(SETTINGS.map((k) => [k, settings.data[snake(k)]])) : seed()
    tables.forEach((t, i) => { data[t] = lists[i].map((r) => fromRow(t, r)) })
    data.activity.reverse()
    const d = normalize(data)
    dbRef.current = d
    synced.current = snapshot(d)
    setDb(d)
    // Until the admin first saves the workspace, the defaults apply; the admin's first visit stores them.
    if (!settings.data && WRITE_ROLES.workspace.includes(role)) { synced.current.settings = null; save() }
  }, [save])

  const enter = useCallback(async (sess) => {
    setSession(sess)
    if (!sess) { setUser(null); userRef.current = null; setPhase('signedOut'); return }
    if (linkState.setPassword) { setPhase('setpw'); return }
    setPhase('loading')
    const { data: member, error } = await sb.from('members').select('role, name').eq('email', sess.user.email.toLowerCase()).maybeSingle()
    if (error) { setError("Couldn't check your access: " + error.message); setPhase('error'); return }
    const u = toUser(sess.user, member)
    setUser(u); userRef.current = u
    if (!u.role) { setPhase('noAccess'); return }
    try { await loadDb(u.role); setPhase('ready') } catch (e) { console.error(e); setError("Couldn't load your CRM from Supabase: " + e.message); setPhase('error') }
  }, [loadDb])

  useEffect(() => {
    let first = true
    sb.auth.getSession().then(({ data }) => { first = false; enter(data.session) })
    const { data: sub } = sb.auth.onAuthStateChange((event, sess) => {
      if (first) return
      if (event === 'SIGNED_OUT') enter(null)
      else if (event === 'SIGNED_IN' && !userRef.current) enter(sess)
      else if (event === 'USER_UPDATED' && sess && userRef.current) {
        const u = { ...userRef.current, name: sess.user.user_metadata?.name || userRef.current.name }
        setUser(u); userRef.current = u
      }
    })
    return () => sub.subscription.unsubscribe()
  }, [enter])

  const signOut = useCallback(async () => { await sb.auth.signOut(); dbRef.current = null; setDb(null) }, [])
  const finishSetPassword = useCallback(async () => {
    linkState.setPassword = false
    history.replaceState(null, '', '/')
    const { data } = await sb.auth.getSession()
    enter(data.session)
  }, [enter])

  const value = useMemo(() => ({ db, user, session, phase, error, mutate, save, can, canSee, signOut, enter, finishSetPassword }), [db, user, session, phase, error, mutate, save, can, canSee, signOut, enter, finishSetPassword])
  const ui = useMemo(() => ({ toasts, toast, modal, openModal: (m) => setModal(m), closeModal: () => setModal(null) }), [toasts, toast, modal])
  return (
    <Ctx.Provider value={value}>
      <UiCtx.Provider value={ui}>{children}</UiCtx.Provider>
    </Ctx.Provider>
  )
}

export const useStore = () => useContext(Ctx)
export const useUi = () => useContext(UiCtx)

// Page-level read-only check: the role can see the page but not write the table it edits.
export function useReadOnly(page) {
  const { can } = useStore()
  return PAGE_TABLE[page] ? !can(PAGE_TABLE[page]) : false
}

// Derived helpers bound to the current db.
export function useCrm() {
  const { db } = useStore()
  return useMemo(() => {
    const contactOf = (id) => db.contacts.find((c) => c.id === id)
    const stageType = (stage) => db.stageTypes[stage] || 'Active'
    const colorOf = (kind, name) => { const c = db.colors[kind]?.[name]; return /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#8d8798' }
    return {
      contactOf,
      contactName: (id) => contactOf(id)?.name || '—',
      stageType,
      isWon: (d) => stageType(d.stage) === 'Won',
      isOpen: (d) => stageType(d.stage) === 'Active',
      colorOf,
      contactOptions: () => db.contacts.map((c) => [c.id, `${c.name}${c.company ? ' · ' + c.company : ''}`]),
    }
  }, [db])
}

// When a deal's stage changes, push the equivalent status onto the lead.
// Exact name match wins; for Won stages with no matching status name, fall back to "Closed".
export function syncContactFromDeal(d, deal) {
  const contact = d.contacts.find((c) => c.id === deal.contactId)
  if (!contact) return
  if (d.statuses.includes(deal.stage)) contact.status = deal.stage
  else if ((d.stageTypes[deal.stage] || 'Active') === 'Won') {
    const closed = d.statuses.find((s) => s.toLowerCase() === 'closed') || d.statuses.find((s) => !d.stages.includes(s))
    if (closed) contact.status = closed
  }
}
// When a lead's stage changes, push the same name onto their open deals' stage (if it exists there).
export function syncDealsFromContact(d, contact) {
  if (!d.stages.includes(contact.status)) return
  d.deals.filter((x) => x.contactId === contact.id && (d.stageTypes[x.stage] || 'Active') === 'Active').forEach((x) => { x.stage = contact.status })
}
