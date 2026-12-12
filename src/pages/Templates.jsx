import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, FileText, Trash2, Copy } from 'lucide-react'
import { useStore, useUi, fillTemplate } from '../store/store'
import { Page, Empty } from '../components/ui'

const VARS = ['{{contact.first_name}}', '{{contact.name}}', '{{lead.name}}', '{{user.first_name}}']

export default function Templates() {
  const { state, add, update, remove } = useStore()
  const { toast } = useUi()
  const [sel, setSel] = useState(state.templates[0]?.id)
  const t = state.templates.find((x) => x.id === sel)
  const sampleLead = state.leads[0]
  const sample = { lead: sampleLead, contact: state.contacts.find((c) => c.leadId === sampleLead?.id), user: state.users.find((u) => u.id === state.me) }

  const create = () => { const n = add('templates', { name: 'New template', subject: '', body: '' }); setSel(n.id) }
  const insert = (v) => update('templates', t.id, { body: (t.body || '') + v })

  return (
    <Page>
      <div className="page-head">
        <div><div className="h1">Email Templates</div><p>Reusable emails with merge fields — used in the composer and sequences.</p></div>
        <button className="btn primary" onClick={create}><Plus size={15} /> New Template</button>
      </div>
      <div className="grid-dash" style={{ gridTemplateColumns: '300px 1fr' }}>
        <div className="card" style={{ padding: 6, alignSelf: 'start' }}>
          <AnimatePresence initial={false}>
            {state.templates.map((x, i) => (
              <motion.div key={x.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0, transition: { delay: i * 0.04 } }} exit={{ opacity: 0, height: 0 }} className={'palette-item' + (x.id === sel ? ' on' : '')} onClick={() => setSel(x.id)}>
                <FileText size={15} />
                <div className="grow"><div style={{ color: 'var(--text)', fontWeight: 600 }} className="ellipsis">{x.name}</div><div className="small dim ellipsis">{x.subject || 'No subject'}</div></div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <AnimatePresence mode="wait">
          {t ? (
            <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="col" style={{ gap: 18 }}>
              <div className="card pad">
                <div className="row between" style={{ marginBottom: 14 }}>
                  <input className="h2" value={t.name} onChange={(e) => update('templates', t.id, { name: e.target.value })} style={{ background: 'none', border: 'none', outline: 'none', flex: 1 }} />
                  <div className="row" style={{ gap: 6 }}>
                    <button className="btn sm" onClick={() => { const n = add('templates', { name: t.name + ' (copy)', subject: t.subject, body: t.body }); setSel(n.id); toast('Template duplicated') }}><Copy size={13} /> Duplicate</button>
                    <button className="btn sm danger" onClick={() => { remove('templates', t.id); setSel(state.templates.find((x) => x.id !== t.id)?.id); toast('Template deleted') }}><Trash2 size={13} /></button>
                  </div>
                </div>
                <div className="field"><label className="label">Subject</label><input className="input" value={t.subject} onChange={(e) => update('templates', t.id, { subject: e.target.value })} /></div>
                <div className="field"><label className="label">Body</label><textarea className="textarea" style={{ minHeight: 220 }} value={t.body} onChange={(e) => update('templates', t.id, { body: e.target.value })} /></div>
                <div className="row wrap" style={{ gap: 6 }}><span className="small dim">Insert:</span>{VARS.map((v) => <button key={v} className="tag orange" onClick={() => insert(v)}>{v}</button>)}</div>
              </div>
              <div className="card pad">
                <div className="small dim" style={{ marginBottom: 8 }}>Live preview · {sample.contact?.name} at {sampleLead?.name}</div>
                <div className="h3" style={{ marginBottom: 10 }}>{fillTemplate(t.subject, sample) || <span className="dim">No subject</span>}</div>
                <div className="t-body" style={{ color: 'var(--text)' }}>{fillTemplate(t.body, sample)}</div>
              </div>
            </motion.div>
          ) : (
            <Empty icon={FileText} title="No template selected" />
          )}
        </AnimatePresence>
      </div>
    </Page>
  )
}
