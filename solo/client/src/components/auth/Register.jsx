import { useState } from 'react';

export default function Register({ api, onIn, say, onSwitch }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (form.password !== form.confirmPassword) {
      say('CHECK PASSWORD', 'Password and confirm password do not match.');
      return;
    }
    setBusy(true);
    try {
      const { confirmPassword, ...payload } = form;
      const result = await api('/auth/register', 'POST', payload);
      if (!result?.token) throw new Error('Registration response did not contain a token.');
      localStorage.setItem('token', result.token);
      if (result.user) localStorage.setItem('soloUser', JSON.stringify(result.user));
      onIn();
    } catch (error) {
      say('REGISTER ERROR', error.message || 'Unable to create account.');
    } finally {
      setBusy(false);
    }
  };

  return <form className="auth-form" onSubmit={submit}>
    <label>Hunter name<input type="text" autoComplete="name" maxLength={30} value={form.name}
      onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" /></label>
    <label>Email address<input type="email" autoComplete="email" required value={form.email}
      onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="hunter@example.com" /></label>
    <label>Password<input type="password" autoComplete="new-password" required minLength={8} value={form.password}
      onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" /></label>
    <label>Confirm password<input type="password" autoComplete="new-password" required minLength={8} value={form.confirmPassword}
      onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} placeholder="Enter password again" /></label>
    <button className="auth-primary" type="submit" disabled={busy}>{busy ? 'Creating hunter…' : 'AWAKEN YOUR ACCOUNT'}</button>
    <p className="auth-switch">Already registered? <button type="button" onClick={onSwitch}>Log in</button></p>
  </form>;
}
