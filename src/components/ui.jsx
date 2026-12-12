import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, animate } from 'framer-motion'
import { useEffect, useId, useState } from 'react'
import { Mail, Phone, StickyNote, MessageSquare, CalendarDays, RefreshCw, Check as CheckIcon, X, CheckSquare } from 'lucide-react'
import { initials, useStore } from '../store/store'

export const spring = { type: 'spring', stiffness: 380, damping: 32 }
export const ease = [0.22, 1, 0.36, 1]

export function Page({ children, className = '' }) {
  return (
    <motion.div
      className={'page ' + className}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
      transition={{ duration: 0.4, ease }}
    >
      {children}
    </motion.div>
  )
}

export const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.05 } } }
export const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } } }

export function Stagger({ children, className, style, as = 'div' }) {
  const C = motion[as]
  return <C className={className} style={style} variants={stagger} initial="hidden" animate="show">{children}</C>
}
export function Item({ children, className, style, as = 'div', ...rest }) {
  const C = motion[as]
  return <C className={className} style={style} variants={item} {...rest}>{children}</C>
}

export function Avatar({ name, color, size = 30 }) {
  const palette = ['#ff6a00', '#ff8f3d', '#ffb27a', '#ffb020', '#e0553a', '#ff7a45']
  const c = color || palette[(name || '').split('').reduce((a, ch) => a + ch.charCodeAt(0), 0) % palette.length]
  return <div className="avatar" style={{ width: size, height: size, background: c, fontSize: size * 0.38 }}>{initials(name)}</div>
}

export function UserAvatar({ id, size = 26 }) {
  const { state } = useStore()
  const u = state.users.find((x) => x.id === id)
  if (!u) return null
  return <span title={u.name}><Avatar name={u.name} color={u.color} size={size} /></span>
}

export function StatusPill({ status }) {
  const { state } = useStore()
  const s = state.leadStatuses.find((x) => x.id === status) || { label: status, color: '#777' }
  return <span className="pill"><span className="dot" style={{ background: s.color, boxShadow: `0 0 8px ${s.color}` }} />{s.label}</span>
}

export function StagePill({ stage }) {
  const { state } = useStore()
  const s = state.oppStages.find((x) => x.id === stage)
  const color = s?.type === 'won' ? 'var(--green)' : s?.type === 'lost' ? 'var(--red)' : 'var(--orange)'
  return <span className="pill"><span className="dot" style={{ background: color }} />{s?.label}</span>
}

export function Check({ on, onChange }) {
  return (
    <motion.div className={'check' + (on ? ' on' : '')} whileTap={{ scale: 0.8 }} onClick={(e) => { if (onChange) { e.stopPropagation(); onChange(!on) } }}>
      <AnimatePresence>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring}><CheckIcon size={11} strokeWidth={3.5} /></motion.span>}</AnimatePresence>
    </motion.div>
  )
}

export function Toggle({ on, onChange }) {
  return (
    <button className={'toggle' + (on ? ' on' : '')} onClick={() => onChange(!on)} style={{ display: 'flex', justifyContent: on ? 'flex-end' : 'flex-start', padding: 3 }}>
      <motion.div layout transition={spring} style={{ position: 'static' }} />
    </button>
  )
}

export function Tabs({ tabs, value, onChange }) {
  const id = useId()
  return (
    <div className="tabs">
      {tabs.map((t) => {
        const v = t.value ?? t
        const active = v === value
        return (
          <button key={v} className={'tab' + (active ? ' active' : '')} onClick={() => onChange(v)}>
            {active && <motion.div layoutId={'tab' + id} className="tab-bg" transition={spring} />}
            {t.icon && <t.icon size={14} />}
            <span>{t.label ?? t}</span>
          </button>
        )
      })}
    </div>
  )
}

export function AnimatedNumber({ value, format = (n) => Math.round(n).toLocaleString() }) {
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    const controls = animate(display, value, { duration: 1.1, ease, onUpdate: (v) => setDisplay(v) })
    return () => controls.stop()
    // eslint-disable-next-line
  }, [value])
  return <>{format(display)}</>
}

export function Modal({ open, onClose, title, children, footer, wide }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div
            className={'modal' + (wide ? ' wide' : '')}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={spring}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div className="h2">{title}</div>
              <button className="btn ghost icon sm" onClick={onClose}><X size={16} /></button>
            </div>
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-foot">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const ACT = {
  email: { icon: Mail, cls: 'chip-email' },
  call: { icon: Phone, cls: 'chip-call' },
  note: { icon: StickyNote, cls: 'chip-note' },
  sms: { icon: MessageSquare, cls: 'chip-sms' },
  meeting: { icon: CalendarDays, cls: 'chip-meeting' },
  status: { icon: RefreshCw, cls: 'chip-status' },
  task: { icon: CheckSquare, cls: 'chip-task' },
}
export function ActIcon({ type, size = 32 }) {
  const a = ACT[type] || ACT.note
  const I = a.icon
  return <div className={'icon-chip ' + a.cls} style={{ width: size, height: size }}><I size={size * 0.47} /></div>
}

export function Empty({ icon: I, title, sub, action }) {
  return (
    <motion.div className="empty" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
      {I && <I size={44} />}
      <div className="h3" style={{ color: 'var(--text-2)' }}>{title}</div>
      {sub && <div className="small" style={{ marginTop: 4 }}>{sub}</div>}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </motion.div>
  )
}

export function Spotlight({ children, className = '', style, ...rest }) {
  // card with mouse-follow orange glow
  const x = useMotionValue(-200), y = useMotionValue(-200)
  const sx = useSpring(x, { stiffness: 300, damping: 30 }), sy = useSpring(y, { stiffness: 300, damping: 30 })
  const bg = useTransform([sx, sy], ([a, b]) => `radial-gradient(320px circle at ${a}px ${b}px, rgba(255,106,0,.11), transparent 70%)`)
  return (
    <motion.div
      className={'card ' + className}
      style={style}
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); x.set(e.clientX - r.left); y.set(e.clientY - r.top) }}
      onMouseLeave={() => { x.set(-200); y.set(-200) }}
      {...rest}
    >
      <motion.div style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', background: bg, pointerEvents: 'none' }} />
      {children}
    </motion.div>
  )
}
