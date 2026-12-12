import { useState } from 'react';
import Login from './login.jsx';
import Register from './Register.jsx';
import './auth-page.css';

export default function AuthPage({ api, onIn, say }) {
  const [mode, setMode] = useState('login');

  return (
    <main className="auth-screen">
      <section className="auth-panel">
        <div className="auth-emblem">S</div>
        <p className="auth-kicker">SYSTEM INTERFACE // HUNTER NETWORK</p>
        <h1>SOLO <span>SYSTEM</span></h1>
        <p className="auth-subtitle">Your growth. Your quests. Your evolution.</p>

        <div className="auth-tabs" role="tablist" aria-label="Authentication">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'active' : ''}
            onClick={() => setMode('login')}
          >
            LOGIN
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={mode === 'register' ? 'active' : ''}
            onClick={() => setMode('register')}
          >
            REGISTER
          </button>
        </div>

        {mode === 'login' ? (
          <Login api={api} onIn={onIn} say={say} onSwitch={() => setMode('register')} />
        ) : (
          <Register api={api} onIn={onIn} say={say} onSwitch={() => setMode('login')} />
        )}

        <p className="auth-foot">AUTHORIZED HUNTERS ONLY · BUILD YOUR NEXT LEVEL</p>
      </section>
    </main>
  );
}
