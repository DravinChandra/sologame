import { useEffect, useRef, useState } from 'react';
import LevelAvatar from './LevelAvatar';
const TIPS = ['Small daily sessions beat one long session. Start with 25 minutes.', 'Write a 3-line summary after studying. Recall builds memory.', 'Rest is part of the plan. Sleep protects your streak.', 'Pick one quest and finish it before opening another.'];
export default function AvatarPanel({ api, say, d, evt }) {
  const [a, setA] = useState(null), [mode, setMode] = useState('idle'), [msg, setMsg] = useState(TIPS[Math.floor(Math.random() * TIPS.length)]), tm = useRef();
  const flash = (m, ms = 2600) => { setMode(m); clearTimeout(tm.current); tm.current = setTimeout(() => setMode('idle'), ms); };
  const load = () => api('/avatar').then((r) => {
    setA(r);
    if (r.stage > r.seenStage) { flash('evolve', 4200); setMsg(`Evolution complete: ${r.stageName}. Unlocked: ${r.unlocks.slice(-3).join(', ')}.`); say('EVOLUTION', `${r.stageName} stage unlocked`); api('/avatar/seen', 'POST'); }
  }).catch(() => setA(false));
  useEffect(() => { load(); }, [d.xp]);
  useEffect(() => {
    if (!evt) return;
    if (evt.k === 'celebrate') { flash('celebrate'); setMsg('Quest complete. That is real progress, not just points.'); }
    if (evt.k === 'levelup') { flash('levelup', 3200); setMsg(`Level ${d.level.level} reached. Your consistency is paying off.`); }
    if (evt.k === 'focus') { flash('focus', 3200); setMsg('New mission loaded. Start with the smallest first step.'); }
  }, [evt]);
  useEffect(() => () => clearTimeout(tm.current), []);
  if (a === null) return <div className="c">Loading avatar...</div>;
  if (a === false) return <div className="c">Could not load avatar data. Check the server connection.</div>;
  const col = a.colors[a.prefs.color]?.hex || '#3fb2ff';
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(290px,1fr))', gap: 14 }}>
    <div className="c" style={{ padding: 6 }}><LevelAvatar level={a.level} stage={a.stage} mode={mode} color={col} />
      <div className="m" style={{ textAlign: 'center' }}>Drag to rotate</div>
      <div style={{ textAlign: 'center' }}>{['idle', 'walk', 'celebrate', 'focus'].map((m) => <button key={m} className={mode === m ? 'on' : 'g'} onClick={() => flash(m, m === 'idle' ? 1 : 3000)}>{m}</button>)}</div></div>
    <div>
      <div className="c"><h2 style={{ margin: 0 }}>{a.name}</h2><span className="m">Stage {a.stage}: {a.stageName} · Level {a.level} · {a.xp} XP</span>
        <div className="bar"><i style={{ width: a.into / a.next * 100 + '%', transition: 'width .8s' }} /></div><div className="m">{a.into} / {a.next} XP to level {a.level + 1}</div>
        <p style={{ borderLeft: `3px solid ${col}`, paddingLeft: 10 }} aria-live="polite">{msg}</p></div>
      <div className="c"><b>Unlocked</b><div className="m">{a.unlocks.join(' · ')}</div>
        {a.nextStage ? <p><b>Next evolution:</b> {a.nextStage.name} at level {a.nextStage.level}<br /><span className="m">Unlocks {a.nextStage.unlocks.join(', ')}</span></p> : <p className="m">Maximum stage reached.</p>}</div>
      <div className="c"><b>Badges</b><div>{a.badges.map((b) => <span key={b.name} className="tag" style={{ opacity: b.got ? 1 : .35 }}>{b.name}</span>)}</div>
        <p><b>Suit color</b></p>{a.colors.map((c, i) => <button key={c.name} disabled={!c.unlocked} className={a.prefs.color === i ? 'on' : 'g'} style={{ borderColor: c.hex, opacity: c.unlocked ? 1 : .4 }} title={c.unlocked ? c.name : `Unlocks at stage ${c.stage}`}
          onClick={() => api('/avatar', 'PUT', { color: i }).then(setA).catch((e) => say('ERROR', e.message))}>{c.name}</button>)}</div>
    </div></div>;
}