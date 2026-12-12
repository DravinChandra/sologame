import { useState } from 'react';

export default function Login({ api, onIn, say, onSwitch }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const result = await api('/auth/login', 'POST', form);
      if (!result?.token) throw new Error('Login response did not contain a token.');
      localStorage.setItem('token', result.token);
      if (result.user) localStorage.setItem('soloUser', JSON.stringify(result.user));
      onIn();
    } catch (error) {
      say('LOGIN ERROR', error.message || 'Unable to log in.');
    } finally {
      setBusy(false);
    }
  };

  return <form className="auth-form" onSubmit={submit}>
    <label>Email address<input type="email" autoComplete="email" required value={form.email}
      onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="hunter@example.com" /></label>
    <label>Password<input type="password" autoComplete="current-password" required minLength={8} value={form.password}
      onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Enter your password" /></label>
    <button className="auth-primary" type="submit" disabled={busy}>{busy ? 'Entering system…' : 'ENTER THE SYSTEM'}</button>
    <p className="auth-switch">New hunter? <button type="button" onClick={onSwitch}>Create account</button></p>
  </form>;
}
