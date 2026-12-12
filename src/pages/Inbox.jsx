import { useMemo, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Inbox as InboxIcon, Check, Clock, Reply, Phone, ExternalLink, Send, MailOpen, Mail, MessageSquare } from 'lucide-react'
import { useStore, useUi, timeAgo, fmtDate, fmtTime } from '../store/store'
import { Avatar, ActIcon, Tabs, Empty, spring } from '../components/ui'
import { useCall } from '../components/Modals'

export default function Inbox() {
  const { state, update, add } = useStore()
  const { toast } = useUi()
  const startCall = useCall()
  const [tab, setTab] = useState('todo')
  const [sel, setSel] = useState(null)
  const [reply, setReply] = useState('')

  const items = useMemo(() => {
    let list = state.activities.filter((a) => (a.type === 'email' || a.type === 'sms') && new Date(a.date) <= Date.now())
    if (tab === 'todo') list = list.filter((a) => a.direction === 'inbound' && !a.read)
    if (tab === 'inbound') list = list.filter((a) => a.direction === 'inbound')
    if (tab === 'sent') list = list.filter((a) => a.direction === 'outbound')
    return list.sort((a, b) => new Date(b.date) - new Date(a.date))
  }, [state.activities, tab])

  useEffect(() => { if (!items.find((i) => i.id === sel)) setSel(items[0]?.id || null) }, [items]) // eslint-disable-line
  const cur = state.activities.find((a) => a.id === sel)
  const lead = cur && state.leads.find((l) => l.id === cur.leadId)
  const contact = cur && state.contacts.find((c) => c.id === cur.contactId)
  const thread = cur ? state.activities.filter((a) => a.contactId === cur.contactId && a.type === cur.type && new Date(a.date) <= Date.now()).sort((a, b) => new Date(a.date) - new Date(b.date)) : []

  const done = (a) => { update('activities', a.id, { read: true }); toast('Marked as done') }
  const snooze = (a) => {
    update('activities', a.id, { read: true })
    add('tasks', { leadId: a.leadId, text: `Reply to ${contact?.name}: ${a.subject || 'SMS'}`, due: new Date(Date.now() + 864e5).toISOString(), assigneeId: state.me, done: false })
    toast('Snoozed until tomorrow — task created')
  }
  const sendReply = () => {
    if (!reply.trim()) return
    add('activities', { type: cur.type, direction: 'outbound', leadId: cur.leadId, contactId: cur.contactId, userId: state.me, subject: cur.subject ? (cur.subject.startsWith('Re:') ? cur.subject : 'Re: ' + cur.subject) : undefined, body: reply, date: new Date().toISOString(), read: true })
    update('activities', cur.id, { read: true })
    setReply('')
    toast(cur.type === 'sms' ? 'SMS sent' : 'Reply sent ✉️')
  }
  const counts = { todo: state.activities.filter((a) => (a.type === 'email' || a.type === 'sms') && a.direction === 'inbound' && !a.read && new Date(a.date) <= Date.now()).length }

  return (
    <motion.div className="inbox" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="inbox-list">
        <div style={{ padding: '18px 18px 12px', position: 'sticky', top: 0, background: 'rgba(7,7,7,.92)', backdropFilter: 'blur(10px)', zIndex: 2, borderBottom: '1px solid var(--line)' }}>
          <div className="row between" style={{ marginBottom: 12 }}>
            <div className="h2">Inbox</div>
            <span className="small dim">{counts.todo} need attention</span>
          </div>
          <Tabs value={tab} onChange={setTab} tabs={[{ value: 'todo', label: 'To do' }, { value: 'inbound', label: 'Received' }, { value: 'sent', label: 'Sent' }, { value: 'all', label: 'All' }]} />
        </div>
        <AnimatePresence initial={false}>
          {items.map((a, i) => {
            const l = state.leads.find((x) => x.id === a.leadId)
            const c = state.contacts.find((x) => x.id === a.contactId)
            return (
              <motion.div
                key={a.id}
                layout
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0, transition: { delay: Math.min(i * 0.02, 0.3) } }}
                exit={{ opacity: 0, x: 60, height: 0, padding: 0 }}
                transition={spring}
                className={'inbox-item' + (a.id === sel ? ' on' : '') + (!a.read && a.direction === 'inbound' ? ' unread' : '')}
                onClick={() => setSel(a.id)}
              >
                <Avatar name={c?.name} size={36} />
                <div className="grow">
                  <div className="row between">
                    <span className="inbox-title ellipsis">{c?.name}</span>
                    <span className="small dim" style={{ flexShrink: 0 }}>{timeAgo(a.date)}</span>
                  </div>
                  <div className="small muted ellipsis row" style={{ gap: 6 }}>{a.type === 'sms' ? <MessageSquare size={11} /> : <Mail size={11} />}{a.subject || a.body}</div>
                  <div className="small dim ellipsis">{l?.name}</div>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
        {items.length === 0 && <Empty icon={InboxIcon} title="Inbox zero 🎉" sub="Nothing needs your attention right now." />}
      </div>

      <div className="inbox-read">
        <AnimatePresence mode="wait">
          {cur ? (
            <motion.div key={cur.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
              <div className="row between wrap" style={{ marginBottom: 20, gap: 12 }}>
                <div className="row">
                  <Avatar name={contact?.name} size={46} />
                  <div>
                    <div className="h2">{contact?.name}</div>
                    <div className="small muted">{contact?.title} · <Link to={`/leads/${cur.leadId}`} className="link">{lead?.name}</Link></div>
                  </div>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <button className="btn sm" onClick={() => startCall(contact)}><Phone size={13} /> Call</button>
                  <button className="btn sm" onClick={() => snooze(cur)}><Clock size={13} /> Snooze</button>
                  {!cur.read && <button className="btn sm primary" onClick={() => done(cur)}><Check size={13} /> Done</button>}
                  {cur.read && cur.direction === 'inbound' && <button className="btn sm" onClick={() => update('activities', cur.id, { read: false })}><MailOpen size={13} /> Mark unread</button>}
                  <Link to={`/leads/${cur.leadId}`} className="btn sm ghost icon"><ExternalLink size={13} /></Link>
                </div>
              </div>
              {cur.subject && <div className="h1" style={{ fontSize: 22, marginBottom: 18 }}>{cur.subject}</div>}

              <div className="col" style={{ gap: 12 }}>
                {thread.map((m, i) => {
                  const mine = m.direction === 'outbound'
                  const who = mine ? state.users.find((u) => u.id === m.userId)?.name : contact?.name
                  return (
                    <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }} className="t-content" style={{ ...(m.id === cur.id ? { borderColor: 'rgba(255,106,0,.4)' } : {}), ...(cur.type === 'sms' ? { maxWidth: '70%', alignSelf: mine ? 'flex-end' : 'flex-start', background: mine ? 'rgba(255,106,0,.12)' : '#141414' } : {}) }}>
                      <div className="row between small">
                        <div className="row" style={{ gap: 8 }}><ActIcon type={m.type} size={24} /><b>{who}</b><span className="dim">{mine ? 'to ' + contact?.name : ''}</span></div>
                        <span className="dim">{fmtDate(m.date)} · {fmtTime(m.date)}</span>
                      </div>
                      {m.subject && m.id !== cur.id && <div style={{ fontWeight: 600, marginTop: 8 }}>{m.subject}</div>}
                      <div className="t-body" style={{ marginTop: 10, color: 'var(--text)' }}>{m.body}</div>
                    </motion.div>
                  )
                })}
              </div>

              <motion.div className="card" style={{ marginTop: 18, padding: 14 }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.15 } }}>
                <div className="row small muted" style={{ marginBottom: 8, gap: 6 }}><Reply size={13} /> Reply to {contact?.name} {cur.type === 'sms' ? `· ${contact?.phone}` : `<${contact?.email}>`}</div>
                <textarea className="textarea" placeholder="Write a reply…" value={reply} onChange={(e) => setReply(e.target.value)} onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && sendReply()} />
                <div className="row between" style={{ marginTop: 10 }}>
                  <span className="small dim"><span className="kbd">Ctrl</span> + <span className="kbd">Enter</span></span>
                  <motion.button whileTap={{ scale: 0.94 }} className="btn primary" onClick={sendReply}><Send size={14} /> Send</motion.button>
                </div>
              </motion.div>
            </motion.div>
          ) : (
            <Empty key="empty" icon={InboxIcon} title="Select a conversation" />
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
