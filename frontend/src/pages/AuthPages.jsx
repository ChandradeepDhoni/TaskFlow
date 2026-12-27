import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Command, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

function AuthShell({ children }) {
  return <main className="auth-page"><section className="auth-showcase"><div className="auth-brand"><span className="brand-mark"><Command size={19} strokeWidth={2.5} /></span><span>taskflow</span></div><div className="showcase-content"><span className="eyebrow"><span className="eyebrow-dot" /> YOUR TEAM, IN SYNC</span><h1>Make room for<br /><span>great work.</span></h1><p>Bring your tasks, your team, and your best ideas together in one calm, clear workspace.</p><div className="showcase-points"><div><span><Check size={15} /></span>See what matters at a glance</div><div><span><Check size={15} /></span>Keep work moving forward</div><div><span><Check size={15} /></span>Make every day count</div></div></div><div className="showcase-footer"><span>Thoughtful work starts here.</span><span>© 2025 TaskFlow</span></div></section><section className="auth-form-side"><div className="auth-form-wrap">{children}</div><div className="auth-side-note"><LockKeyhole size={13} /> Your workspace is private and secure</div></section></main>;
}

export function LoginPage() {
  const { session, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (session?.token) return <Navigate to="/dashboard" replace />;

  async function submit(event) {
    event.preventDefault(); setError('');
    if (!email.trim() || !password) return setError('Enter your email and password to continue.');
    setBusy(true);
    try {
      const next = await apiRequest('/auth/login', { method: 'POST', body: { email: email.trim(), password } });
      signIn(next);
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <AuthShell><div className="auth-heading"><span className="auth-overline">WELCOME BACK</span><h2>Sign in to TaskFlow</h2><p>Pick up right where you left off.</p></div><form className="auth-form" onSubmit={submit} noValidate>
    <label htmlFor="login-email">Email address</label><div className="input-wrap"><Mail size={17} /><input id="login-email" type="email" autoComplete="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
    <div className="label-row"><label htmlFor="login-password">Password</label></div><div className="input-wrap"><LockKeyhole size={17} /><input id="login-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} /><button type="button" className="input-action" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((v) => !v)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
    {error && <div className="auth-error" role="alert">{error}</div>}<button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} {!busy && <ArrowRight size={17} />}</button>
  </form><p className="auth-switch">New to TaskFlow? <Link to="/register">Create an account <ArrowRight size={14} /></Link></p></AuthShell>;
}

export function RegisterPage() {
  const { session, signIn } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  if (session?.token) return <Navigate to="/dashboard" replace />;

  async function submit(event) {
    event.preventDefault(); setError('');
    if (name.trim().length < 2) return setError('Your name must be at least 2 characters.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (password.length < 8) return setError('Choose a password with at least 8 characters.');
    setBusy(true);
    try {
      const next = await apiRequest('/auth/register', { method: 'POST', body: { name: name.trim(), email: email.trim(), password } });
      signIn(next); navigate('/dashboard', { replace: true });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <AuthShell><div className="auth-heading"><span className="auth-overline">GET STARTED</span><h2>Create your account</h2><p>A little more focus goes a long way.</p></div><form className="auth-form" onSubmit={submit} noValidate>
    <label htmlFor="register-name">Your name</label><div className="input-wrap"><UserRound size={17} /><input id="register-name" type="text" autoComplete="name" placeholder="Alex Morgan" value={name} onChange={(e) => setName(e.target.value)} /></div>
    <label htmlFor="register-email">Email address</label><div className="input-wrap"><Mail size={17} /><input id="register-email" type="email" autoComplete="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
    <label htmlFor="register-password">Password</label><div className="input-wrap"><LockKeyhole size={17} /><input id="register-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} /><button type="button" className="input-action" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((v) => !v)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
    {error && <div className="auth-error" role="alert">{error}</div>}<button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'} {!busy && <ArrowRight size={17} />}</button>
  </form><p className="auth-switch">Already have an account? <Link to="/login">Sign in <ArrowRight size={14} /></Link></p></AuthShell>;
}
