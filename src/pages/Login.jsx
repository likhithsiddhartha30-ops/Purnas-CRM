import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { LogIn } from 'lucide-react'
import { sb, useStore, LINK, linkState } from '../store/store'
import { CRM_NAME } from '../config'
import { spring } from '../components/ui'

/* Only people on the team list can get in. They set up their account here with the email the admin added
   (the database refuses any other), or through an invite email; a reset link opens the set-password screen. */
export default function Login({ setPassword }) {
  const { session, finishSetPassword, enter } = useStore()
  const invited = linkState.invited
  const [mode, setMode] = useState(setPassword ? 'setpw' : LINK.has('setup') || location.hash === '#setup' ? 'signup' : 'signin')
  const [f, setF] = useState({ name: session?.user?.user_metadata?.name || '', email: '', password: '', confirm: '' })
  const [msg, setMsg] = useState(LINK.get('error_description') ? LINK.get('error_description').replace(/\+/g, ' ') + '. Ask for a new link.' : '')
  const [busy, setBusy] = useState(false)
  const s = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const setpw = mode === 'setpw', signup = mode === 'signup'
  const redirect = new URL('/login', location.origin).href

  const forgot = async () => {
    const email = f.email.trim().toLowerCase()
    if (!email) return setMsg('Enter your email above, then press Forgot password.')
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: redirect })
    setMsg(error ? error.message : 'If that email has an account, a link to reset the password is on its way.')
  }

  const submit = async (e) => {
    e.preventDefault()
    const password = f.password, email = f.email.trim().toLowerCase(), name = f.name.trim()
    setBusy(true)
    try {
      if (setpw) {
        if (invited && !name) return setMsg('Enter your name.')
        if (password.length < 6) return setMsg('Password needs at least 6 characters.')
        if (password !== f.confirm) return setMsg("Passwords don't match.")
        const { error } = await sb.auth.updateUser({ password, ...(invited && { data: { name } }) })
        if (error) return setMsg(error.message)
        return finishSetPassword()
      }
      if (signup) {
        if (!email || !name) return setMsg('Enter your name and email.')
        if (password.length < 6) return setMsg('Password needs at least 6 characters.')
        if (password !== f.confirm) return setMsg("Passwords don't match.")
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: redirect } })
        if (error) return setMsg(/database error|not been added/i.test(error.message) ? "That email isn't on the team yet. Ask your admin to add you first." : error.message)
        if (!data.session) { setMode('signin'); return setMsg('Almost there: open the confirmation link we emailed you, then sign in.') }
        history.replaceState(null, '', '/')
        return enter(data.session)
      }
      if (!email || !password) return setMsg('Enter your email and password.')
      const { data, error } = await sb.auth.signInWithPassword({ email, password })
      if (error) return setMsg(error.message === 'Invalid login credentials' ? "That email and password don't match." : error.message)
      history.replaceState(null, '', '/')
      enter(data.session)
    } finally { setBusy(false) }
  }

  const title = setpw ? (invited ? 'Welcome aboard' : 'Choose a new password') : signup ? 'Set up your account' : 'Welcome back'
  const sub = setpw ? `Set the password for ${session?.user?.email}.` : signup ? 'Use the email your admin added to the team.' : `Sign in to ${CRM_NAME}.`

  return (
    <div className="auth-wrap">
      <div className="auth-glow" />
      <motion.form className="auth-card card" onSubmit={submit} noValidate initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={spring}>
        <div className="row" style={{ marginBottom: 22 }}>
          <div className="brand-logo">{CRM_NAME[0]}</div>
          <div className="brand-name">{CRM_NAME.split(' ')[0]}<span>{CRM_NAME.split(' ').slice(1).join(' ')}</span></div>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={mode} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
            <div className="h1" style={{ fontSize: 26 }}>{title}</div>
            <p className="muted" style={{ margin: '6px 0 20px' }}>{sub}</p>
            {(signup || (setpw && invited)) && <div className="field"><label className="label" htmlFor="name">Your name</label><input id="name" className="input" autoComplete="name" value={f.name} onChange={s('name')} /></div>}
            {!setpw && <div className="field"><label className="label" htmlFor="email">Email</label><input id="email" className="input" type="email" autoComplete="email" value={f.email} onChange={s('email')} /></div>}
            <div className="field"><label className="label" htmlFor="password">Password</label><input id="password" className="input" type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={f.password} onChange={s('password')} /></div>
            {(setpw || signup) && <div className="field"><label className="label" htmlFor="confirm">Confirm password</label><input id="confirm" className="input" type="password" autoComplete="new-password" value={f.confirm} onChange={s('confirm')} /></div>}
          </motion.div>
        </AnimatePresence>
        <AnimatePresence>{msg && <motion.p className="auth-msg" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} aria-live="polite">{msg}</motion.p>}</AnimatePresence>
        <motion.button whileTap={{ scale: 0.97 }} className="btn primary" type="submit" disabled={busy} style={{ width: '100%', padding: 12, marginTop: 6 }}>
          {busy ? <span className="spinner" /> : <LogIn size={15} />}{setpw ? 'Save password' : signup ? 'Create account' : 'Sign in'}
        </motion.button>
        {!setpw && (
          <div className="auth-switch">
            {signup
              ? <button type="button" onClick={() => { setMode('signin'); setMsg('') }}>Back to sign in</button>
              : <><button type="button" onClick={forgot}>Forgot password?</button><span className="dim">·</span><button type="button" onClick={() => { setMode('signup'); setMsg('') }}>First time? Set up your account</button></>}
          </div>
        )}
        <p className="small dim" style={{ textAlign: 'center', marginTop: 16 }}>Access is by invitation only.</p>
      </motion.form>
    </div>
  )
}

export function NoAccess() {
  const { user, signOut } = useStore()
  return (
    <div className="auth-wrap">
      <div className="auth-glow" />
      <motion.div className="auth-card card" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={spring}>
        <div className="h1" style={{ fontSize: 26 }}>No access yet</div>
        <p className="muted" style={{ margin: '8px 0 20px' }}>{user?.email} isn't on the team list for this CRM. Ask your admin to add you, then sign in again.</p>
        <button className="btn primary" onClick={signOut}>Sign out</button>
      </motion.div>
    </div>
  )
}
