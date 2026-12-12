import { useEffect, useState, lazy, Suspense } from 'react';
import AICenter from './components/AICenter.jsx';
import { motion, AnimatePresence } from 'framer-motion';
import SoloCharacter from './components/SoloCharacter.jsx';
import MasterDashboard from './components/dashboard/MasterDashboard.jsx';
import AuthPage from './components/auth/AuthPage.jsx';
import './solo-character.css';
const Scene = lazy(() => import('./Scene.jsx'));
const AvatarPanel = lazy(() => import('./components/AvatarPanel.jsx'));

// In Vercel, set VITE_API_URL to:
// https://sologame-hseb.onrender.com
// Do not include /api at the end; this file adds it automatically.
const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '');

const api = async (p, m = 'GET', b) => {
  // All requests go directly to the Render backend in production.
  const path = p.startsWith('/') ? p : `/${p}`;
  let response;

  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      method: m,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(localStorage.token
          ? { Authorization: `Bearer ${localStorage.token}` }
          : {})
      },
      body: b === undefined ? undefined : JSON.stringify(b)
    });
  } catch (error) {
    throw new Error(
      'Cannot connect to the backend. Check VITE_API_URL and Render deployment.'
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      (typeof data.error === 'string' && data.error) ||
      (typeof data.message === 'string' && data.message) ||
      `Request failed (${response.status})`;
    throw new Error(message);
  }

  return data;
};

const ATTR = ['INTELLIGENCE', 'STRENGTH', 'DISCIPLINE', 'KNOWLEDGE', 'WEALTH', 'CHARISMA'];
const DOM = 'Artificial Intelligence,Machine Learning,AI Agents,Large Language Models,Full-Stack Development,Cloud Computing,Cybersecurity,Data Science,Blockchain,Semiconductor Technology,Robotics,Computer Vision,Startups,Entrepreneurship,Scientific Research,Emerging Technologies'.split(',');
const CR = ['Understanding', 'Accuracy', 'Source quality', 'Critical thinking', 'Original analysis', 'Practical application', 'Clear presentation'];
const REASONS = ['Too much workload', 'Forgot or lost track', 'Illness or health', 'Emergency', 'Approved break', 'Other'];
const RANKS = [['E', 1], ['D', 5], ['C', 10], ['B', 20], ['A', 30], ['S', 45], ['SS', 60], ['National', 80]];
const rank = (l) => [...RANKS].reverse().find((r) => l >= r[1])[0];

const Bar = ({ v }) => (
  <div className="bar">
    <motion.i
      initial={{ width: 0 }}
      animate={{ width: Math.min(100, v) + '%' }}
      transition={{ duration: .8 }}
    />
  </div>
);

const Card = ({ children }) => (
  <motion.div className="c" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
    {children}
  </motion.div>
);

function Auth({ onIn, say }) {
  const [f, setF] = useState({ email: '', password: '' });
  const go = (m) => api('/auth/' + m, 'POST', f)
    .then((r) => { localStorage.token = r.token; onIn(); })
    .catch((e) => say('ERROR', e.message));

  return (
    <Card>
      <h2>SOLO SYSTEM</h2>
      <input type="email" autoComplete="email" placeholder="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      <input type="password" autoComplete="current-password" placeholder="password (8+ chars)" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
      <button onClick={() => go('login')}>Log in</button>
      <button className="g" onClick={() => go('register')}>Register</button>
    </Card>
  );
}

const QRow = ({ q, act }) => (
  <Card>
    <b>{q.title}</b>
    <span className="tag">{q.difficulty}</span>
    <span className="tag">{q.xp} XP</span>
    <span className="tag">{q.status}</span>
    <div className="m">
      {q.minutes} min · due {new Date(q.deadline).toLocaleDateString()} · {q.criteria}
    </div>
    {q.status === 'active' && <>
      <button onClick={() => act(q._id, 'complete')}>Complete</button>
      <button className="g" onClick={() => act(q._id, 'reschedule')}>Tomorrow</button>
      <button className="g" onClick={() => act(q._id, 'skip')}>Skip</button>
    </>}
    {q.status === 'missed' && <button onClick={() => act(q._id, 'recover')}>Recovery quest</button>}
  </Card>
);

function Research({ say }) {
  const [list, setList] = useState([]);
  const [p, setP] = useState(null);
  const [t, setT] = useState('');
  const [dm, setDm] = useState(DOM[0]);
  const [sc, setSc] = useState(Array(7).fill(3));
  const [gaps, setGaps] = useState(null);
  const [s, setS] = useState({ title: '', author: '', URL: '' });

  const ld = () => api('/research').then(setList);
  const open = (id) => api('/research/' + id).then((x) => { setP(x); setGaps(null); });

  useEffect(() => { ld(); }, []);

  const upd = (k, v) => setP({ ...p, [k]: v });

  const save = () => api('/research/' + p._id, 'PUT', {
    title: p.title,
    domain: p.domain,
    objectives: p.objectives || '',
    notes: p.notes || '',
    findings: p.findings || '',
    conclusion: p.conclusion || ''
  }).then(() => say('SYSTEM', 'Saved'))
    .catch((e) => say('ERROR', e.message));

  if (!p) {
    return <>
      <Card>
        <h3>Research Lab</h3>
        <input placeholder="Research title" value={t} onChange={(e) => setT(e.target.value)} />
        <select value={dm} onChange={(e) => setDm(e.target.value)}>
          {DOM.map((d) => <option key={d}>{d}</option>)}
        </select>
        <button onClick={() => t && api('/research', 'POST', { title: t, domain: dm }).then((x) => { setT(''); ld(); open(x._id); })}>
          New project
        </button>
      </Card>
      {list.map((r) => (
        <Card key={r._id}>
          <b>{r.title}</b>
          <span className="tag">{r.domain}</span>
          <span className="tag">{r.submitted ? 'submitted' : 'draft'}</span>
          <button className="g" onClick={() => open(r._id)}>Open</button>
        </Card>
      ))}
    </>;
  }

  return <>
    <Card>
      <button className="g" onClick={() => { setP(null); ld(); }}>Back</button>
      <h3>{p.title}</h3>
      {['objectives', 'notes', 'findings', 'conclusion'].map((k) => (
        <div key={k}>
          <span className="m">{k}</span>
          <textarea rows="3" value={p[k] || ''} onChange={(e) => upd(k, e.target.value)} />
        </div>
      ))}
      <button onClick={save}>Save</button>
      <button className="g" onClick={() => api(`/research/${p._id}/analyze`, 'POST').then((r) => setGaps(r.gaps))}>Check gaps</button>
      {gaps && <p className="m">{gaps.length ? gaps.join(' ') : 'Structure looks complete.'}</p>}
    </Card>

    <Card>
      <h3>Sources</h3>
      <p className="m">Only add sources you actually found. Nothing is generated for you.</p>
      {(p.sources || []).map((x) => (
        <div key={x._id}>{x.title} <span className="tag">{x.verificationStatus}</span></div>
      ))}
      <input placeholder="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
      <input placeholder="Author" value={s.author} onChange={(e) => setS({ ...s, author: e.target.value })} />
      <input placeholder="URL (optional)" value={s.URL} onChange={(e) => setS({ ...s, URL: e.target.value })} />
      <button onClick={() => s.title && api(`/research/${p._id}/sources`, 'POST', {
        title: s.title,
        author: s.author || undefined,
        URL: s.URL || undefined,
        sourceType: 'Article'
      }).then(() => { setS({ title: '', author: '', URL: '' }); open(p._id); })
        .catch((e) => say('ERROR', e.message))}>
        Add
      </button>
    </Card>

    {!p.submitted && (
      <Card>
        <h3>Submit for XP (self-score 1 to 5)</h3>
        {CR.map((c, i) => (
          <label key={c} className="m">
            {c}
            <select value={sc[i]} onChange={(e) => setSc(sc.map((x, j) => j === i ? +e.target.value : x))}>
              {[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
        ))}
        <button onClick={() => api(`/research/${p._id}/submit`, 'POST', { scores: sc }).then((r) => {
          say('QUEST COMPLETED', `Research submitted, +${r.evaluation.xp} XP`);
          open(p._id);
        }).catch((e) => say('ERROR', e.message))}>
          Submit
        </button>
      </Card>
    )}
  </>;
}

function Consequences({ say }) {
  const [h, setH] = useState([]);
  const [rep, setRep] = useState(null);
  const ld = () => {
    api('/penalties/history').then(setH);
    api('/accountability/weekly').then(setRep);
  };

  useEffect(ld, []);

  return <>
    <Card>
      <h3>System Consequences</h3>
      <p className="m">Accountability, not guilt. XP is never removed.</p>
      {rep && <p>Score (7d): <b>{rep.completionRate ?? '--'}%</b> · missed {rep.missedQuests} · recovered {rep.recoveredQuests}</p>}
      <button onClick={() => api('/accountability/review', 'POST', { accepted: true }).then(() => say('SYSTEM', 'Weekly review saved'))}>
        Save weekly review
      </button>
    </Card>

    {h.map((p) => (
      <Card key={p._id}>
        <b>{p.questId?.title}</b>
        <span className="tag">{p.consequenceType}</span>
        <span className="tag">{p.status}</span>
        <div>
          <select value={p.reason} onChange={(e) => api('/penalties/reason', 'PUT', { id: p._id, reason: e.target.value }).then(ld)}>
            <option value="">Why was it missed?</option>
            {REASONS.map((r) => <option key={r}>{r}</option>)}
          </select>
          {p.status !== 'appealed' && (
            <button className="g" onClick={() => api('/penalties/appeal', 'POST', { id: p._id, reason: p.reason }).then(() => {
              say('SYSTEM', 'Appeal accepted, quest reopened');
              ld();
            })}>
              Appeal
            </button>
          )}
        </div>
      </Card>
    ))}
    {!h.length && <Card><span className="m">Nothing missed.</span></Card>}
  </>;
}

export default function App() {
  const [ok, setOk] = useState(!!localStorage.token);
  const [d, setD] = useState(null);
  const [tab, setTab] = useState('Dashboard');
  const [toasts, setT] = useState([]);
  const [nq, setNq] = useState({ title: '', difficulty: 'Normal', attr: 0 });
  const [evt, setEvt] = useState(null);

  const say = (h, m) => {
    const id = Math.random();
    setT((x) => [...x, { id, h, m }]);
    setTimeout(() => setT((x) => x.filter((y) => y.id !== id)), 4000);
  };

  const load = () => api('/quests').then(setD).catch(() => {
    localStorage.removeItem('token');
    setOk(false);
  });

  useEffect(() => {
    if (ok) api('/penalties/evaluate', 'POST').then(load).catch(() => load());
  }, [ok]);

  const act = (id, a) => {
    const before = d.level.level;
    api(`/quests/${id}/${a}`, 'POST').then((r) => {
      if (a === 'complete') {
        say('QUEST COMPLETED', `+${r.gained} XP`);
        setEvt({ k: 'celebrate', t: Date.now() });
        if (r.level.level > before) {
          say('LEVEL UP', `You have reached Level ${r.level.level}.`);
          setEvt({ k: 'levelup', t: Date.now() });
        }
      }
      if (a === 'recover') say('SYSTEM', 'Recovery quest created');
      load();
    }).catch((e) => say('ERROR', e.message));
  };

  const lvl = d ? d.level.level : 1;

  const body = () => {
    if (tab === 'Avatar') {
      return <Suspense fallback={<Card>Loading avatar...</Card>}>
        <AvatarPanel api={api} say={say} d={d} evt={evt} />
      </Suspense>;
    }

    if (tab === 'Research') return <Research say={say} />;
    if (tab === 'Consequences') return <Consequences say={say} />;
    if (tab === 'AI') {
  return <AICenter d={d} say={say} onRefresh={load} />;
}

    if (tab === 'Character') {
      return <>
        <SoloCharacter level={lvl} />
        {ATTR.map((n, i) => (
          <Card key={n}>
            <b>{n}</b>
            <span className="m">{d.attr[i]} XP</span>
            <Bar v={d.attr[i] / Math.max(50, ...d.attr) * 100} />
          </Card>
        ))}
      </>;
    }

    if (tab === 'Quests') {
      return <>
        <Card>
          <h3>New quest</h3>
          <input placeholder="Title" value={nq.title} onChange={(e) => setNq({ ...nq, title: e.target.value })} />
          <select value={nq.difficulty} onChange={(e) => setNq({ ...nq, difficulty: e.target.value })}>
            {['Easy', 'Normal', 'Hard', 'Epic', 'Legendary'].map((x) => <option key={x}>{x}</option>)}
          </select>
          <select value={nq.attr} onChange={(e) => setNq({ ...nq, attr: +e.target.value })}>
            {ATTR.map((x, i) => <option key={x} value={i}>{x}</option>)}
          </select>
          <button onClick={() => nq.title && api('/quests', 'POST', {
            ...nq,
            minutes: 30,
            deadline: new Date(Date.now() + 864e5).toISOString()
          }).then(() => {
            setNq({ ...nq, title: '' });
            load();
          }).catch((e) => say('ERROR', e.message))}>
            Add
          </button>
        </Card>
        {d.quests.map((q) => <QRow key={q._id} q={q} act={act} />)}
      </>;
    }

    // Main dashboard: uses the modular components from components/dashboard.
    const questList = Array.isArray(d.quests) ? d.quests : [];
    const completedCount = questList.filter((q) =>
      q.status === 'completed' || q.completed === true
    ).length;

    // Backend attributes are stored as an array in this order:
    // INTELLIGENCE, STRENGTH, DISCIPLINE, KNOWLEDGE, WEALTH, CHARISMA.
    const attributes = {
      intelligence: Number(d.attr?.[0] || 0),
      strength: Number(d.attr?.[1] || 0),
      discipline: Number(d.attr?.[2] || 0),
      knowledge: Number(d.attr?.[3] || 0),
      wealth: Number(d.attr?.[4] || 0),
      charisma: Number(d.attr?.[5] || 0),
    };

    let savedUser = {};
    try {
      savedUser = JSON.parse(localStorage.getItem('soloUser') || '{}');
    } catch {
      savedUser = {};
    }

    const dashboardUser = {
      name: d.user?.name || d.name || savedUser.name || 'Hunter',
      email: d.user?.email || d.email || savedUser.email || '',
      level: lvl,
      rank: rank(lvl) + '-RANK',
      // `into` and `next` are the current-level progress values used by the old UI.
      xp: Number(d.level?.into ?? 0),
      nextLevelXp: Math.max(1, Number(d.level?.next ?? 100)),
      avatar: d.user?.avatar || savedUser.avatar || '',
    };

    return <>
      <div style={{ marginBottom: 16 }}>
        <button onClick={() => api('/quests/generate', 'POST')
          .then(() => {
            setEvt({ k: 'focus', t: Date.now() });
            say('SYSTEM', 'Daily quests generated');
            load();
          })
          .catch((e) => say('ERROR', e.message))}>
          Generate daily quests
        </button>
      </div>

      <MasterDashboard
        user={dashboardUser}
        stats={{
          completed: completedCount,
          total: questList.length,
          streak: Number(d.streak || 0),
          totalXp: Number(d.xp || 0),
        }}
        attributes={attributes}
        quests={questList.map((q) => ({
          ...q,
          completed: q.status === 'completed' || q.completed === true,
          description: q.description || q.criteria || '',
          category: q.category || ATTR[q.attr] || 'GENERAL',
        }))}
        activities={[]}
        onQuestComplete={(quest) => act(
          quest._id || quest.id,
          quest.status === 'missed' ? 'recover' : 'complete'
        )}
        onNavigate={(nextTab) => {
          const target = {
            dashboard: 'Dashboard',
            quests: 'Quests',
            stats: 'Character',
          }[nextTab];
          if (target) setTab(target);
        }}
      />
    </>;
  };

  return <>
    {ok && <Suspense fallback={null}><Scene level={lvl} /></Suspense>}

    <div className="ui">
      {!ok ? <AuthPage api={api} onIn={() => setOk(true)} say={say} /> : !d ? null : <>
        <nav>
          <b>SOLO SYSTEM</b>
          {['Dashboard', 'Quests', 'Avatar', 'Character' ,'AI', 'Research', 'Consequences'].map((t) => (
            <button key={t} className={t === tab ? 'on' : 'g'} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
          <button className="g" onClick={() => {
            localStorage.removeItem('token');
            setOk(false);
            setD(null);
          }}>
            Log out
          </button>
        </nav>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: .2 }}
          >
            {body()}
          </motion.div>
        </AnimatePresence>
      </>}
    </div>

    <div id="t">
      {toasts.map((x) => (
        <motion.div className="n" key={x.id} initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
          <b style={{ color: '#3fb2ff' }}>[{x.h}]</b> {x.m}
        </motion.div>
      ))}
    </div>
  </>;
}
