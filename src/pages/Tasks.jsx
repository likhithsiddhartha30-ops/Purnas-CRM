import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, CheckSquare, Flame } from 'lucide-react'
import { useStore, useUi, useCrm, useReadOnly } from '../store/store'
import { day, fmtDate, dueInfo, uid, FOLLOWUP_DAYS } from '../store/model'
import { Page, PageHead, Tabs, Check, Due, Person, Empty } from '../components/ui'

const FILTERS = {
  open: (t) => !t.done,
  today: (t) => !t.done && t.due && t.due <= day(),
  high: (t) => !t.done && t.priority === 'High',
  done: (t) => t.done,
  all: () => true,
}

export default function Tasks() {
  const { db, mutate } = useStore()
  const { openModal } = useUi()
  const { contactName, contactOptions } = useCrm()
  const readOnly = useReadOnly('tasks')
  const [filter, setFilter] = useState('open')

  const taskForm = (existing, preset) => openModal({
    title: existing ? 'Edit task' : 'New task', readOnly, key: existing?.id || 'new-task' + (preset?.contactId || ''),
    values: existing || preset || {},
    fields: [
      { name: 'title', label: 'Task', required: true, full: true },
      { name: 'contactId', label: 'Related lead', type: 'select', options: [['', 'None'], ...contactOptions()], full: true },
      { name: 'due', label: 'Due date', type: 'date', default: day() },
      { name: 'priority', label: 'Priority', type: 'select', options: [['Normal', 'Normal'], ['High', 'High']], default: 'Normal' },
    ],
    onSave: (data) => {
      if (existing) mutate((d) => { Object.assign(d.tasks.find((t) => t.id === existing.id), data) })
      else mutate((d) => { d.tasks.push({ id: uid(), done: false, ...data }) }, `New task: ${data.title}`)
    },
    onDelete: existing && (() => mutate((d) => { d.tasks = d.tasks.filter((t) => t.id !== existing.id) })),
  })
  const toggle = (t, v) => mutate((d) => { d.tasks.find((x) => x.id === t.id).done = v }, v ? `Completed: ${t.title}` : null)

  const list = db.tasks.filter(FILTERS[filter]).sort((a, b) => a.done - b.done || (a.due || '9').localeCompare(b.due || '9'))
  // Leads in the first three lead stages with no open task and no upcoming call are slipping through the cracks.
  const working = db.statuses.slice(0, 3)
  const stale = db.contacts.filter((c) => working.includes(c.status)
    && !db.tasks.some((t) => !t.done && t.contactId === c.id)
    && !db.calls.some((k) => k.status === 'Scheduled' && k.date >= day() && k.contactId === c.id))

  return (
    <Page>
      <PageHead eyebrow={`Tasks & Follow-ups · ${db.tasks.filter((t) => !t.done).length} open`} title="Small steps," glow="done well">
        {!readOnly && <button className="btn primary" onClick={() => taskForm()}><Plus size={15} /> New task</button>}
      </PageHead>

      <div style={{ marginBottom: 16 }}>
        <Tabs value={filter} onChange={setFilter} tabs={[{ value: 'open', label: 'Open' }, { value: 'today', label: 'Due now' }, { value: 'high', label: 'High priority' }, { value: 'done', label: 'Completed' }, { value: 'all', label: 'All' }]} />
      </div>

      <div className="grid-2col">
        <div className="card" style={{ padding: 6 }}>
          <AnimatePresence initial={false} mode="popLayout">
            {list.map((t) => (
              <motion.div key={t.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.25 }}
                className={'task-row' + (t.done ? ' done' : '')}>
                <Check on={t.done} disabled={readOnly} onChange={(v) => toggle(t, v)} />
                <div className="grow" style={{ cursor: 'pointer', minWidth: 0 }} onClick={() => taskForm(t)}>
                  <div className="t-title">{t.title}</div>
                  <div className="small dim">{contactName(t.contactId)}</div>
                </div>
                {t.priority === 'High' && <span className="tag red row" style={{ gap: 4 }}><Flame size={11} />High</span>}
                <Due info={t.done ? { cls: 'later', text: dueInfo(t.due).text } : dueInfo(t.due)} />
              </motion.div>
            ))}
          </AnimatePresence>
          {!list.length && <Empty icon={CheckSquare} title="All clear" sub="No tasks in this view." />}
        </div>

        <div className="card" style={{ alignSelf: 'start' }}>
          <div className="card-head"><div className="h2">Needs a follow-up</div><span className="tag orange">{stale.length}</span></div>
          <p className="small muted" style={{ padding: '12px 20px 0' }}>Leads in your first three lead stages with no open task and no call booked.</p>
          <div className="list">
            <AnimatePresence initial={false}>
              {stale.map((c) => (
                <motion.div key={c.id} layout className="list-item" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                  <div className="grow"><Person name={c.name} meta={`${c.source} · added ${fmtDate(c.created)}`} /></div>
                  {!readOnly && <button className="btn sm" onClick={() => taskForm(null, { title: `Follow up with ${c.name.split(' ')[0]}`, contactId: c.id, due: day(FOLLOWUP_DAYS) })}><Plus size={12} /> Follow-up</button>}
                </motion.div>
              ))}
            </AnimatePresence>
            {!stale.length && <Empty title="Every active lead has a next step." />}
          </div>
        </div>
      </div>
    </Page>
  )
}
