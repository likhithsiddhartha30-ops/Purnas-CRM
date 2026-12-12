import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, Download, Archive, RotateCcw } from 'lucide-react'
import { useStore, useUi, useCrm } from '../store/store'
import { day, uid, download, toCSV, parseCSV, normalize, assignColor, TABLES } from '../store/model'
import { CRM_NAME } from '../config'
import { Page, PageHead, Modal } from '../components/ui'

const APPS = [
  ['Google Calendar', 'Sync booked calls both ways.', 'G'],
  ['Gmail', 'Log emails against each lead.', 'M'],
  ['WhatsApp Business', 'Message leads from their profile.', 'W'],
  ['Instagram', 'Turn DMs and form fills into leads.', 'IG'],
  ['Meta Ads', 'Pull spend, clicks and leads per campaign.', 'f'],
  ['Calendly', 'New bookings appear as calls.', 'C'],
  ['Stripe', 'Mark deals won when payment lands.', 'S'],
  ['Zapier', 'Connect anything else.', 'Z'],
  ['Slack', 'Get a ping when a deal is won.', '#'],
]

export default function Integrations() {
  const { db, mutate } = useStore()
  const { toast } = useUi()
  const { contactName } = useCrm()
  const [pending, setPending] = useState(null) // backup waiting for confirmation

  const exportLeads = () => download(`leads-${day()}.csv`, toCSV([['name', 'company', 'email', 'phone', 'stage', 'source', 'added'], ...db.contacts.map((c) => [c.name, c.company, c.email, c.phone, c.status, c.source, c.created])]))
  const exportDeals = () => download(`deals-${day()}.csv`, toCSV([['deal', 'lead', 'value', 'paid upfront', 'payment method', 'stage', 'close'], ...db.deals.map((d) => [d.title, contactName(d.contactId), d.value, d.paidUpfront, d.paymentMethod, d.stage, d.close])]))
  const exportBackup = () => download(`${CRM_NAME.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-backup-${day()}.json`, JSON.stringify(db, null, 2), 'application/json')

  const importLeads = async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return
    const rows = parseCSV(await file.text())
    if (rows.length < 2) return toast('That file has no rows to import.', 'error')
    const head = rows[0].map((h) => h.trim().toLowerCase())
    const col = (...names) => head.findIndex((h) => names.includes(h))
    const ix = { name: col('name', 'full name'), company: col('company'), email: col('email'), phone: col('phone'), status: col('stage', 'status', 'lead stage'), source: col('source') }
    if (ix.name < 0) return toast('The first row needs a "name" column.', 'error')
    let added = 0
    mutate((d) => {
      rows.slice(1).forEach((r) => {
        const get = (k) => (ix[k] >= 0 ? (r[ix[k]] || '').trim() : '')
        if (!get('name')) return
        const status = d.statuses.find((s) => s.toLowerCase() === get('status').toLowerCase()) || d.statuses[0]
        const source = get('source') || d.sources[0]
        if (!d.sources.includes(source)) { d.sources.push(source); assignColor(d, 'sources', source) }
        d.contacts.push({ id: uid(), name: get('name'), company: get('company'), email: get('email'), phone: get('phone'), status, source, created: day(), notes: '' })
        added++
      })
    }, `Imported leads from ${file.name}`)
    toast(`Imported ${added} lead${added === 1 ? '' : 's'}.`)
  }

  const pickBackup = async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return
    let data; try { data = JSON.parse(await file.text()) } catch { return toast("That isn't a valid backup file.", 'error') }
    if (!Array.isArray(data.contacts) || !Array.isArray(data.deals)) return toast("That isn't a backup from this CRM.", 'error')
    setPending(data)
  }
  const restore = () => {
    const data = normalize(structuredClone(pending))
    mutate((d) => { Object.keys(TABLES).forEach((t) => { d[t] = data[t] }); ['stages', 'stageTypes', 'statuses', 'sources', 'colors', 'views', 'integrations', 'revenueGoal'].forEach((k) => { d[k] = data[k] }) })
    setPending(null); toast('Backup restored.')
  }
  const toggleApp = (name) => {
    const on = !db.integrations[name]
    mutate((d) => { d.integrations = { ...d.integrations, [name]: on } }, `${name} ${on ? 'marked as connected' : 'disconnected'}`)
  }

  return (
    <Page>
      <PageHead eyebrow="Integrations" title="Plug in" glow="your tools" />

      <motion.div className="card pad" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="h2">Import &amp; export</div>
        <p className="small muted" style={{ margin: '6px 0 14px' }}>Bring leads in from a spreadsheet (CSV with a "name" column, plus optional company, email, phone, stage, source), or take your data out.</p>
        <div className="row wrap">
          <label className="btn primary file-btn"><Upload size={14} /> Import leads (CSV)<input type="file" accept=".csv,text/csv" onChange={importLeads} hidden /></label>
          <button className="btn" onClick={exportLeads}><Download size={14} /> Export leads</button>
          <button className="btn" onClick={exportDeals}><Download size={14} /> Export deals</button>
          <button className="btn" onClick={exportBackup}><Archive size={14} /> Download full backup</button>
          <label className="btn file-btn"><RotateCcw size={14} /> Restore backup<input type="file" accept=".json,application/json" onChange={pickBackup} hidden /></label>
        </div>
      </motion.div>

      <div className="h2" style={{ margin: '28px 0 10px' }}>Apps</div>
      <div className="notice">Won-deal alerts to Discord and call sync to Google Calendar run through Make webhooks set up in Supabase (see <code>supabase/wins.sql</code> and <code>supabase/calendar-make-setup.md</code>). The buttons below only mark an app as set up on this page.</div>
      <div className="apps">
        {APPS.map(([name, desc, mark], i) => {
          const on = !!db.integrations[name]
          return (
            <motion.div key={name} className="card pad hover-lift" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.05 * i } }}>
              <div className="row">
                <div className="app-mark">{mark}</div>
                <div><div className="h3">{name}</div><AnimatePresence mode="wait"><motion.div key={String(on)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="small" style={{ color: on ? 'var(--green)' : 'var(--text-3)' }}>{on ? '● Marked as connected' : '○ Not connected'}</motion.div></AnimatePresence></div>
              </div>
              <p className="small muted" style={{ margin: '12px 0 14px' }}>{desc}</p>
              <button className={'btn sm' + (on ? '' : ' primary')} onClick={() => toggleApp(name)}>{on ? 'Disconnect' : 'Connect'}</button>
            </motion.div>
          )
        })}
      </div>

      <Modal open={!!pending} onClose={() => setPending(null)} title="Restore this backup?" footer={<><button className="btn ghost" onClick={() => setPending(null)}>Cancel</button><button className="btn primary" onClick={restore}>Replace everything</button></>}>
        <div className="modal-body"><p className="muted">This replaces every lead, deal, call, task, campaign and setting in the CRM with the backup ({pending?.contacts.length} leads, {pending?.deals.length} deals). It can't be undone.</p></div>
      </Modal>
    </Page>
  )
}
