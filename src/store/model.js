// CRM domain model: defaults, helpers and the Supabase row mapping.

export const STAGE_TYPES = ['Active', 'Won', 'Lost']
export const DEFAULT_STAGES = ['Typeform Lead', "Qualified (Didn't Book)", 'Call Booked', "Pitched (Didn't Close)", 'PIF', 'Unqualified', 'In-House Finance']
export const DEFAULT_STAGE_TYPES = { 'Typeform Lead': 'Active', "Qualified (Didn't Book)": 'Active', 'Call Booked': 'Active', "Pitched (Didn't Close)": 'Active', PIF: 'Won', Unqualified: 'Lost', 'In-House Finance': 'Won' }
export const DEFAULT_STATUSES = ['Typeform Lead', "Qualified (Didn't Book)", 'Call Booked', 'No Showed / Cancelled', "Pitched (Didn't Close)", 'Closed', 'Expired', 'Past Due / Inactive', 'Unqualified']
export const DEFAULT_SOURCES = ['Instagram', 'Referral', 'Website', 'Meta Ads', 'YouTube']
export const CALL_TYPES = ['Discovery call', 'Follow-up', 'Demo', 'Onboarding', 'Check-in']
export const CALL_STATUSES = ['Scheduled', 'Completed', 'No-show', 'Cancelled']
export const PAYMENT_METHODS = ['', 'UPI', 'Bank transfer', 'Card', 'Stripe', 'Razorpay', 'PayPal', 'Cash', 'Other']
// Orange-forward palette that still separates well on black.
export const PALETTE = ['#ff6a00', '#3987e5', '#199e70', '#ffb020', '#d55181', '#9085e9', '#e66767', '#ff8f3d']
export const COLOR_KINDS = ['stages', 'statuses', 'sources']
const GRAY = '#7a7a85'
export const NAMED_COLORS = {
  'Typeform Lead': GRAY, "Qualified (Didn't Book)": '#3987e5', 'Call Booked': '#ffb020', 'No Showed / Cancelled': GRAY,
  "Pitched (Didn't Close)": '#ff6a00', Closed: '#3ddc84', Expired: '#199e70', 'Past Due / Inactive': '#199e70', Unqualified: GRAY,
  PIF: '#3ddc84', 'In-House Finance': '#199e70',
}

export const REVENUE_GOAL_DEFAULT = 30000
export const NEW_LEADS_DAYS = 30
export const ACTIVITY_MAX = 40
export const REVENUE_MONTHS = 6
export const MARKETING_WEEKS = 8
export const CLOSE_DAYS_DEFAULT = 14
export const PAST_CALLS_MAX = 10
export const TOP_CLIENTS_MAX = 5
export const FOLLOWUP_DAYS = 1
export const BIG_DEAL_MIN = 10000

export const ROLES = { admin: 'Admin', setter: 'Setter', closer: 'Closer', media_buyer: 'Media buyer', client: 'Client' }
const EVERYONE = Object.keys(ROLES)
export const PAGE_ROLES = {
  dashboard: EVERYONE, settings: EVERYONE,
  leads: ['admin', 'setter', 'closer', 'media_buyer'],
  pipeline: ['admin', 'closer', 'client'],
  calendar: ['admin', 'setter', 'closer'],
  tasks: ['admin', 'setter', 'closer'],
  marketing: ['admin', 'media_buyer', 'client'],
  revenue: ['admin', 'closer', 'client'],
  integrations: ['admin'], team: ['admin'],
}
export const WRITE_ROLES = {
  contacts: ['admin', 'setter', 'closer'], deals: ['admin', 'closer'], calls: ['admin', 'setter', 'closer'], tasks: ['admin', 'setter', 'closer'],
  campaigns: ['admin', 'media_buyer'], activity: ['admin', 'setter', 'closer', 'media_buyer'], workspace: ['admin'],
}
// The table each page edits: a role that can see the page but not write this table gets it read-only.
export const PAGE_TABLE = { leads: 'contacts', pipeline: 'deals', calendar: 'calls', tasks: 'tasks', marketing: 'campaigns', revenue: 'workspace' }

// ---------- small helpers ----------
export const uid = () => Math.random().toString(36).slice(2, 10)
export const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const day = (offset = 0) => { const d = new Date(); d.setDate(d.getDate() + offset); return ymd(d) }
export const parseDay = (s) => new Date(s + 'T00:00')
export const money = (n) => '$' + Math.round(Number(n || 0)).toLocaleString('en-US')
export const pct = (n) => (isFinite(n) ? Math.round(n * 100) : 0) + '%'
export const initials = (name) => (name || '?').split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase()
export const sum = (arr, fn) => arr.reduce((a, x) => a + (Number(fn(x)) || 0), 0)
export const fmtDate = (s, opts = { month: 'short', day: 'numeric' }) => (s ? parseDay(s).toLocaleDateString('en-US', opts) : '—')
export const fmtTime = (t) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
export const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)

export function ago(ts) {
  const m = Math.round((Date.now() - ts) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return m + 'm ago'
  const h = Math.round(m / 60)
  if (h < 24) return h + 'h ago'
  return Math.round(h / 24) + 'd ago'
}
export function dueInfo(date) {
  if (!date) return { cls: 'later', text: 'No date' }
  const diff = Math.round((parseDay(date) - parseDay(day())) / 86400e3)
  if (diff < 0) return { cls: 'overdue', text: diff === -1 ? 'Yesterday' : `${-diff} days overdue` }
  if (diff === 0) return { cls: 'today', text: 'Today' }
  if (diff === 1) return { cls: 'later', text: 'Tomorrow' }
  return { cls: 'later', text: fmtDate(date) }
}
export const relDay = (date) => { const d = dueInfo(date); return d.cls === 'overdue' ? fmtDate(date) : d.text }

// ---------- files ----------
export function download(name, text, type = 'text/csv') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export const toCSV = (rows) => rows.map((r) => r.map((v) => { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v }).join(',')).join('\n')
export function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++ } else q = false } else cur += ch }
    else if (ch === '"') q = true
    else if (ch === ',') { row.push(cur); cur = '' }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = '' }
    else cur += ch
  }
  if (cur || row.length) { row.push(cur); rows.push(row) }
  return rows.filter((r) => r.some((c) => c.trim()))
}

// ---------- data shape ----------
export function seed() {
  return {
    stages: [...DEFAULT_STAGES], stageTypes: { ...DEFAULT_STAGE_TYPES }, statuses: [...DEFAULT_STATUSES], sources: [...DEFAULT_SOURCES],
    contacts: [], deals: [], tasks: [], calls: [], campaigns: [], integrations: {}, revenueGoal: REVENUE_GOAL_DEFAULT, activity: [],
  }
}
export function defaultViews(data) {
  const f = (o) => ({ statuses: [], sources: [], added: 0, deal: 'any', next: 'any', minValue: 0, ...o })
  return [
    { id: uid(), name: 'New this week', filters: f({ added: 7 }) },
    { id: uid(), name: 'Calls booked', filters: f({ next: 'call' }) },
    { id: uid(), name: 'Needs follow-up', filters: f({ statuses: data.statuses.slice(0, 3), next: 'none' }) },
    { id: uid(), name: 'Clients', filters: f({ deal: 'won' }) },
    { id: uid(), name: `Big deals $${(BIG_DEAL_MIN / 1000).toFixed(0)}k+`, filters: f({ minValue: BIG_DEAL_MIN }) },
  ]
}
export function assignColor(data, kind, name) {
  const map = data.colors[kind]
  if (/^#[0-9a-f]{6}$/i.test(map[name] || '')) return
  if (NAMED_COLORS[name]) { map[name] = NAMED_COLORS[name]; return }
  const used = new Set(Object.values(map))
  map[name] = PALETTE.find((c) => !used.has(c)) || PALETTE[Object.keys(map).length % PALETTE.length]
}
export function normalize(data) {
  const fresh = seed()
  data.stages = data.stages?.length ? data.stages : fresh.stages
  data.statuses = data.statuses?.length ? data.statuses : fresh.statuses
  data.sources = data.sources?.length ? data.sources : fresh.sources
  data.contacts ||= []; data.deals ||= []; data.tasks ||= []; data.activity ||= []; data.calls ||= []; data.campaigns ||= []
  data.colors ||= {}
  if (!data.stageTypes || !Object.keys(data.stageTypes).length) {
    data.stageTypes = {}
    data.stages.forEach((s) => { data.stageTypes[s] = DEFAULT_STAGE_TYPES[s] || (/won|closed|pif|paid|finance/i.test(s) ? 'Won' : /lost|unqualified|dead/i.test(s) ? 'Lost' : 'Active') })
  }
  data.stages.forEach((s) => { if (!STAGE_TYPES.includes(data.stageTypes[s])) data.stageTypes[s] = 'Active' })
  if (!Array.isArray(data.views)) data.views = defaultViews(data)
  data.contacts.forEach((c) => { c.source ||= data.sources[0] })
  data.integrations ||= {}
  data.revenueGoal ||= fresh.revenueGoal
  COLOR_KINDS.forEach((kind) => { data.colors[kind] ||= {}; data[kind].forEach((name) => assignColor(data, kind, name)) })
  return data
}

export const TABLES = {
  contacts: ['name', 'company', 'email', 'phone', 'status', 'source', 'created', 'notes'],
  deals: ['title', 'contactId', 'value', 'paidUpfront', 'paymentMethod', 'stage', 'close'],
  calls: ['contactId', 'type', 'status', 'date', 'time', 'duration', 'inviteLead', 'guestEmail', 'notes'],
  tasks: ['title', 'contactId', 'due', 'priority', 'done'],
  campaigns: ['name', 'channel', 'start', 'spend', 'impressions', 'clicks', 'leads'],
  activity: ['text', 'at'],
}
export const TABLE_ORDER = { contacts: 'inserted_at', deals: 'inserted_at', calls: 'inserted_at', tasks: 'inserted_at', campaigns: 'inserted_at', activity: 'at' }
export const SETTINGS = ['stages', 'stageTypes', 'statuses', 'sources', 'colors', 'views', 'integrations', 'revenueGoal']
const DATE_COLS = new Set(['created', 'close', 'date', 'due', 'start', 'time'])
const NUM_COLS = new Set(['value', 'paidUpfront', 'duration', 'spend', 'impressions', 'clicks', 'leads'])
export const snake = (k) => k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase())

export function toRow(db, table, rec) {
  const row = { id: rec.id }
  TABLES[table].forEach((k) => {
    let v = rec[k]
    if (k === 'contactId') v = db.contacts.some((c) => c.id === v) ? v : null
    else if (k === 'at') v = new Date(v || Date.now()).toISOString()
    else if (DATE_COLS.has(k)) v = v || null
    else if (NUM_COLS.has(k)) v = Number(v) || 0
    else if (k === 'done') v = !!v
    else v = v ?? ''
    row[snake(k)] = v
  })
  return row
}
export function fromRow(table, row) {
  const rec = { id: row.id }
  TABLES[table].forEach((k) => {
    let v = row[snake(k)]
    if (k === 'at') v = Date.parse(v)
    else if (k === 'time') v = v ? v.slice(0, 5) : ''
    else if (NUM_COLS.has(k)) v = Number(v) || 0
    else if (k === 'done') v = !!v
    else v = v ?? ''
    rec[k] = v
  })
  return rec
}
export const settingsRow = (db) => ({ id: true, ...Object.fromEntries(SETTINGS.map((k) => [snake(k), db[k]])), updated_at: new Date().toISOString() })
export function snapshot(db) {
  const s = { settings: JSON.stringify({ ...settingsRow(db), updated_at: null }) }
  for (const t in TABLES) s[t] = new Map(db[t].map((r) => [r.id, JSON.stringify(toRow(db, t, r))]))
  return s
}
