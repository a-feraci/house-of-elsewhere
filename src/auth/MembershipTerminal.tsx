import { useState } from 'react'
import type { FormEvent } from 'react'
import { brand } from '../components/brand'
import { supabase, authRedirect } from './supabase'
import type { Membership } from './useMembership'
import './membership.css'

type Mode = 'signin' | 'signup' | 'forgot'
const usernamePattern = /^[A-Za-z0-9_]{3,24}$/

export default function MembershipTerminal({membership,onClose}:{membership:Membership;onClose:()=>void}) {
  const [mode,setMode] = useState<Mode>('signin')
  const [email,setEmail] = useState('')
  const [username,setUsername] = useState<string | null>(null)
  const [password,setPassword] = useState('')
  const [confirm,setConfirm] = useState('')
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [message,setMessage] = useState('')
  const {session,profile,recovery,profileLoading,profileError,configured,ready}=membership
  const suggested=String(session?.user.user_metadata?.username??'')
  const chosenUsername=username??suggested
  const changeMode=(next:Mode)=>{setMode(next);setError('');setMessage('');setPassword('');setConfirm('')}
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if(!supabase||busy)return
    setBusy(true);setError('');setMessage('')
    try {
      if(recovery){
        if(password.length<12||password!==confirm)throw new Error('Use at least 12 characters and enter the same password twice.')
        const {error:err}=await supabase.auth.updateUser({password})
        if(err)throw err
        membership.setRecovery(false);setPassword('');setConfirm('');setMessage('Your password has been updated.')
      } else if(session&&!profile){
        if(!usernamePattern.test(chosenUsername.trim()))throw new Error('Choose 3–24 letters, numbers or underscores.')
        const {error:err}=await supabase.from('profiles').insert({id:session.user.id,username:chosenUsername.trim()})
        if(err) {
          if(err.code==='23505')throw new Error('That username is already taken, or your profile was just created. Try another name or refresh.')
          throw err
        }
        membership.refreshProfile();setMessage('Membership established.')
      } else if(mode==='signup'){
        if(!usernamePattern.test((username??'').trim()))throw new Error('Choose 3–24 letters, numbers or underscores.')
        if(password.length<12||password!==confirm)throw new Error('Use at least 12 characters and enter the same password twice.')
        const {data,error:err}=await supabase.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:authRedirect(),data:{username:(username??'').trim()}}})
        if(err)throw err
        setPassword('');setConfirm('')
        if(!data.session){setMessage('Check your email for a confirmation link. After confirming, return to the terminal to choose your unique username.');setMode('signin')}
      } else if(mode==='forgot'){
        const {error:err}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:authRedirect()})
        if(err)throw err
        setMessage('If an account is associated with that address, a recovery message will be sent.')
      } else {
        const {error:err}=await supabase.auth.signInWithPassword({email:email.trim(),password})
        if(err)throw err
        setPassword('')
      }
    } catch(err) {
      setError(err instanceof Error?err.message:typeof err==='object'&&err!==null&&'message' in err?String(err.message):'Something went wrong. Please try again.')
    } finally {setBusy(false)}
  }
  async function signOut(){
    if(!supabase||busy)return
    setBusy(true);setError('')
    try{const {error:err}=await supabase.auth.signOut();if(err)throw err;changeMode('signin');setUsername(null);setEmail('')}
    catch(err){setError(err instanceof Error?err.message:'Unable to sign out. Try again.')}
    finally{setBusy(false)}
  }
  const title = recovery?'Reset your password':session?(profile?'Your membership':'Choose your identity'):mode==='signup'?'Establish membership':mode==='forgot'?'Recover access':'Welcome back, stranger.'
  return <div className="membership-terminal">
    <div className="terminal-header"><div className="terminal-emblem"><img src={brand.mark} alt="" aria-hidden="true"/></div><div><small>FATE//SYSTEM</small><h2>{title}</h2></div></div>
    {!configured?<div className="terminal-info">Membership services are not configured yet. You can still explore as a guest.</div>:!ready?<div className="terminal-info" role="status">Connecting to the House…</div>:session&&profileLoading&&!recovery?<div className="terminal-info" role="status">Retrieving your membership…</div>:session&&profileError&&!recovery?<div className="terminal-info"><p>Unable to load your membership. The database migration may not have been applied.</p><p className="terminal-error">{profileError}</p><button className="primary" onClick={membership.refreshProfile}>Retry</button><button className="terminal-link" onClick={()=>void signOut()}>Sign out</button></div>:session&&profile&&!recovery?<div className="member-card">
      <div className="card-top"><img src={brand.wordmark} alt="The House of Elsewhere"/><span>MEMBER</span></div>
      <div className="card-mark"><img src={brand.mark} alt="Elsewhere emblem"/></div>
      <h3>{profile.username}</h3><p className="member-number">ID • {profile.id.replaceAll('-','').slice(0,12).toUpperCase()}</p>
      <div className="card-bottom"><span>MEMBERSHIP ESTABLISHED</span><span>{new Date(profile.created_at).getFullYear()}</span></div>
      <div className="member-account"><small>Account email</small><p>{session.user.email}</p></div>
      <button className="primary" onClick={onClose}>Enter the House</button>
      <button className="terminal-link" disabled={busy} onClick={()=>void signOut()}>{busy?'Signing out…':'Sign out'}</button>
    </div>:<form className="terminal-form" onSubmit={submit}>
      {!session&&!recovery&&<label>Email address<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="guest@example.com" required maxLength={254}/></label>}
      {(mode==='signup'&&!session||session&&!profile&&!recovery)&&<label>Username<input value={session?chosenUsername:(username??'')} onChange={e=>setUsername(e.target.value)} autoComplete="username" maxLength={24} minLength={3} pattern="[A-Za-z0-9_]{3,24}" placeholder="Your unique identity" required/><small>3–24 letters, numbers or underscores. Confirm uniqueness after email verification.</small></label>}
      {(recovery||!session&&mode!=='forgot')&&<label>{recovery?'New password':'Password'}<input type="password" autoComplete={mode==='signup'||recovery?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} minLength={mode==='signup'||recovery?12:undefined} required/></label>}
      {(mode==='signup'&&!session||recovery)&&<label>Confirm password<input type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} minLength={12} required/></label>}
      <button type="submit" className="primary" disabled={busy}>{busy?'Connecting…':recovery?'Update password':session?'Activate membership':mode==='signup'?'Create membership':mode==='forgot'?'Send recovery email':'Sign in'}</button>
      {!session&&!recovery&&<nav className="terminal-nav" aria-label="Account options">
        {mode!=='signin'&&<button type="button" className="terminal-link" onClick={()=>changeMode('signin')}>Sign in</button>}
        {mode!=='signup'&&<button type="button" className="terminal-link" onClick={()=>changeMode('signup')}>Create account</button>}
        {mode!=='forgot'&&<button type="button" className="terminal-link" onClick={()=>changeMode('forgot')}>Forgot password?</button>}
      </nav>}
      {session&&<button type="button" className="terminal-link" onClick={()=>void signOut()} disabled={busy}>Sign out</button>}
    </form>}
    {error&&<p className="terminal-error" role="alert">{error}</p>}
    {message&&<p className="terminal-message" role="status">{message}</p>}
  </div>
}
