import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, animate } from 'framer-motion'
import { useEffect, useId, useRef, useState } from 'react'
import { Check as CheckIcon, X } from 'lucide-react'
import { initials } from '../store/model'
import { useCrm } from '../store/store'

export const spring = { type: 'spring', stiffness: 380, damping: 32 }
export const ease = [0.22, 1, 0.36, 1]

export function Page({ children, className = '' }) {
  return (
    <motion.div className={'page ' + className} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }}>
      {children}
    </motion.div>
  )
}

// Eyebrow + headline with a glowing orange phrase, like "The people <glow>behind it</glow>".
export function PageHead({ eyebrow, title, glow, children }) {
  return (
    <div className="page-head">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <motion.h1 className="h1" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease }}>
          {title} <span className="gradient-text">{glow}</span>
        </motion.h1>
      </div>
      {children && <div className="row wrap">{children}</div>}
    </div>
  )
}

export const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.05 } } }
export const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } } }
export function Stagger({ children, className, style }) {
  return <motion.div className={className} style={style} variants={stagger} initial="hidden" animate="show">{children}</motion.div>
}
export function Item({ children, className, style, ...rest }) {
  return <motion.div className={className} style={style} variants={item} {...rest}>{children}</motion.div>
}

export function Avatar({ name, size = 30 }) {
  const palette = ['#ff6a00', '#ff8f3d', '#ffb27a', '#ffb020', '#e0553a', '#ff7a45']
  const c = palette[(name || '').split('').reduce((a, ch) => a + ch.charCodeAt(0), 0) % palette.length]
  return <div className="avatar" style={{ width: size, height: size, background: c, fontSize: size * 0.38 }}>{initials(name)}</div>
}
export function Person({ name, meta, size = 32 }) {
  return (
    <div className="row" style={{ minWidth: 0 }}>
      <Avatar name={name} size={size} />
      <div style={{ minWidth: 0 }}><div style={{ fontWeight: 600 }} className="ellipsis">{name}</div>{meta && <div className="small dim ellipsis">{meta}</div>}</div>
    </div>
  )
}

// A coloured dot plus the name in normal text, so the label never relies on colour alone.
export function Tag({ kind, name }) {
  const { colorOf } = useCrm()
  const c = colorOf(kind, name)
  return <span className="pill"><span className="dot" style={{ background: c, boxShadow: `0 0 8px ${c}` }} />{name || '—'}</span>
}
export function TypeBadge({ type }) {
  return <span className={'type-badge t-' + type}>{type}</span>
}
const CALL_CLS = { Scheduled: 'orange', Completed: 'green', 'No-show': 'red', Cancelled: '' }
export function CallBadge({ status }) {
  return <span className={'tag ' + (CALL_CLS[status] || '')}>{status}</span>
}
const DUE_CLS = { overdue: 'red', today: 'orange', later: '' }
export function Due({ info }) {
  return <span className={'tag ' + DUE_CLS[info.cls]}>{info.text}</span>
}

export function Check({ on, onChange, disabled }) {
  return (
    <motion.div className={'check' + (on ? ' on' : '')} style={disabled ? { opacity: 0.4, cursor: 'default' } : null} whileTap={disabled ? null : { scale: 0.8 }} onClick={(e) => { if (onChange && !disabled) { e.stopPropagation(); onChange(!on) } }} role="checkbox" aria-checked={on}>
      <AnimatePresence>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring} style={{ display: 'flex' }}><CheckIcon size={11} strokeWidth={3.5} /></motion.span>}</AnimatePresence>
    </motion.div>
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
  const from = useRef(0)
  useEffect(() => {
    const controls = animate(from.current, value, { duration: 1.1, ease, onUpdate: (v) => { from.current = v; setDisplay(v) } })
    return () => controls.stop()
  }, [value])
  return <>{format(display)}</>
}

export function Kpi({ label, value, format, sub }) {
  return (
    <Item>
      <Spotlight className="kpi hover-lift">
        <div className="kpi-label">{label}</div>
        <div className="kpi-value">{typeof value === 'number' ? <AnimatedNumber value={value} format={format} /> : value}</div>
        {sub && <div className="kpi-sub">{sub}</div>}
      </Spotlight>
    </Item>
  )
}

export function Modal({ open, onClose, title, children, footer, wide }) {
  useEffect(() => {
    if (!open) return
    const h = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div className={'modal' + (wide ? ' wide' : '')} initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.97 }} transition={spring} onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div className="h2">{title}</div>
              <button className="btn ghost icon sm" onClick={onClose} aria-label="Close"><X size={16} /></button>
            </div>
            {children}
            {footer && <div className="modal-foot">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* Form modal driven by a field list, like the reference CRM's openModal:
   { title, fields:[{name,label,type,options,required,full,default}], values, onSave(data), onDelete, saveLabel, readOnly } */
export function FormModal({ spec, onClose }) {
  const { title, fields, values = {}, onSave, onDelete, saveLabel = 'Save', readOnly } = spec
  const [data, setData] = useState(() => Object.fromEntries(fields.map((f) => [f.name, values[f.name] ?? f.default ?? ''])))
  const [missing, setMissing] = useState(null)
  const [confirmDel, setConfirmDel] = useState(false)
  const submit = (e) => {
    e?.preventDefault()
    const miss = fields.find((f) => f.required && !String(data[f.name] ?? '').trim())
    if (miss) { setMissing(miss.name); return }
    const out = {}
    fields.forEach((f) => { const raw = data[f.name]; out[f.name] = f.type === 'number' ? Number(raw) || 0 : String(raw ?? '').trim() })
    if (onSave(out) !== false) onClose()
  }
  const control = (f) => {
    const common = { className: 'input' + (missing === f.name ? ' invalid' : ''), name: f.name, disabled: readOnly, value: data[f.name], onChange: (e) => { setData({ ...data, [f.name]: e.target.value }); if (missing === f.name) setMissing(null) } }
    if (f.type === 'select') return <select {...common} className={'select' + (missing === f.name ? ' invalid' : '')}>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    if (f.type === 'textarea') return <textarea {...common} className="textarea" rows={3} />
    return <input {...common} type={f.type || 'text'} min={f.type === 'number' ? 0 : undefined} />
  }
  return (
    <form onSubmit={submit} noValidate>
      <div className="modal-body">
        <div className="form-grid">
          {fields.map((f, i) => (
            <motion.div key={f.name} className={'field' + (f.full ? ' full' : '')} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.03 * i } }}>
              <label className="label">{f.label}{f.required && !readOnly ? ' *' : ''}</label>
              {control(f)}
            </motion.div>
          ))}
        </div>
      </div>
      <div className="modal-foot">
        {onDelete && !readOnly && (confirmDel
          ? <><span className="small muted" style={{ marginRight: 'auto' }}>Delete this item?</span><button type="button" className="btn danger" onClick={() => { onDelete(); onClose() }}>Yes, delete</button></>
          : <button type="button" className="btn ghost danger" style={{ marginRight: 'auto' }} onClick={() => setConfirmDel(true)}>Delete</button>)}
        <button type="button" className="btn ghost" onClick={onClose}>{readOnly ? 'Close' : 'Cancel'}</button>
        {!readOnly && <button type="submit" className="btn primary">{saveLabel}</button>}
      </div>
    </form>
  )
}

export function Empty({ icon: I, title, sub, action }) {
  return (
    <motion.div className="empty" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
      {I && <I size={40} />}
      <div className="h3" style={{ color: 'var(--text-2)' }}>{title}</div>
      {sub && <div className="small" style={{ marginTop: 4 }}>{sub}</div>}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </motion.div>
  )
}

export function Spotlight({ children, className = '', style, ...rest }) {
  const x = useMotionValue(-200), y = useMotionValue(-200)
  const sx = useSpring(x, { stiffness: 300, damping: 30 }), sy = useSpring(y, { stiffness: 300, damping: 30 })
  const bg = useTransform([sx, sy], ([a, b]) => `radial-gradient(320px circle at ${a}px ${b}px, rgba(255,106,0,.11), transparent 70%)`)
  return (
    <motion.div className={'card ' + className} style={style}
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); x.set(e.clientX - r.left); y.set(e.clientY - r.top) }}
      onMouseLeave={() => { x.set(-200); y.set(-200) }} {...rest}>
      <motion.div style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', background: bg, pointerEvents: 'none' }} />
      {children}
    </motion.div>
  )
}

/* Single-series column chart. Only the latest bar carries a printed value; the rest show on hover. */
export function ColumnChart({ points, format = String, goal }) {
  const max = Math.max(1, goal || 0, ...points.map((p) => p.value))
  return (
    <div className="colchart">
      <div className="cols">
        {goal ? <div className="goal-line" style={{ bottom: `${(goal / max) * 100}%` }}><span>Goal {format(goal)}</span></div> : null}
        {points.map((p, i) => {
          const last = i === points.length - 1
          return (
            <div key={p.label} className="cc-col" tabIndex={0} title={`${p.label}: ${format(p.value)}`}>
              {last && <span className="col-val">{format(p.value)}</span>}
              <motion.div className={'col-bar' + (last ? ' latest' : '')} initial={{ height: 0 }} animate={{ height: `${(p.value / max) * 100}%` }} transition={{ duration: 0.9, delay: 0.05 * i, ease }} />
              <span className="col-tip">{p.label}: {format(p.value)}</span>
            </div>
          )
        })}
      </div>
      <div className="col-labels">{points.map((p) => <span key={p.label}>{p.short}</span>)}</div>
    </div>
  )
}

export function BarRow({ label, color, value, max, right }) {
  return (
    <div className="bar-row">
      <span className="row" style={{ gap: 8, minWidth: 0 }}><span style={{ width: 8, height: 8, borderRadius: 4, background: color, flexShrink: 0 }} /><span className="ellipsis">{label}</span></span>
      <div className="progress"><motion.div style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${(value / Math.max(1, max)) * 100}%` }} transition={{ duration: 0.9, ease }} /></div>
      <span className="num">{right ?? value}</span>
    </div>
  )
}
