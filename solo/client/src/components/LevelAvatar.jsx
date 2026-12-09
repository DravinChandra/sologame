import { Component, Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sparkles } from '@react-three/drei';

export const stageOf = (l) => (l >= 51 ? 6 : l >= 31 ? 5 : l >= 21 ? 4 : l >= 11 ? 3 : l >= 6 ? 2 : 1);
const GLOW = ['#3fb2ff', '#5aa0ff', '#8a7bff', '#b36bff', '#ff7be0', '#ffc857'];
const ARMOR = { color: '#10163a', metalness: 0.8, roughness: 0.3 };

function Figure({ s, mode, color }) {
  const r = useRef(), head = useRef(), aL = useRef(), aR = useRef(), lL = useRef(), lR = useRef(), orb = useRef(), ring = useRef(), aura = useRef(), halo = useRef(), light = useRef(), wings = useRef();
  const glow = s === 6 ? '#ffc857' : GLOW[s - 1], suit = s === 6 ? '#ffc857' : color;
  useFrame((st, dt) => {
    const t = st.clock.elapsedTime, sw = Math.sin(t * 5), k = 1 - Math.pow(0.001, dt);
    let y = Math.sin(t * 1.6) * 0.03, arm = Math.sin(t * 1.6) * 0.05, armZ = 0.12, leg = 0, hy = 0, sc = 1;
    if (mode === 'walk') { leg = sw * 0.7; arm = -sw * 0.6; y = Math.abs(sw) * 0.05; }
    else if (mode === 'celebrate' || mode === 'levelup') { y = Math.abs(Math.sin(t * 6)) * 0.35; armZ = 2.6 + Math.sin(t * 12) * 0.3; arm = 0; }
    else if (mode === 'focus') { arm = -1.2; hy = Math.sin(t * 3) * 0.4; }
    else if (mode === 'evolve') { sc = 1 + Math.sin(t * 10) * 0.06; y = 0.2 + Math.sin(t * 4) * 0.1; armZ = 1.2; }
    const to = (o, key, v) => { o.rotation[key] += (v - o.rotation[key]) * k; };
    r.current.position.y += (y - r.current.position.y) * k; r.current.scale.setScalar(sc);
    to(aL.current, 'x', arm); to(aR.current, 'x', arm); to(aL.current, 'z', -armZ); to(aR.current, 'z', armZ);
    to(lL.current, 'x', leg); to(lR.current, 'x', -leg); to(head.current, 'y', hy);
    if (orb.current) orb.current.rotation.y = t * 1.5;
    if (ring.current) ring.current.rotation.z = t * 2;
    if (halo.current) halo.current.rotation.z = t;
    if (aura.current) aura.current.scale.setScalar(1 + Math.sin(t * 2) * 0.05 + (mode === 'evolve' ? 0.3 : 0));
    if (wings.current) wings.current.rotation.y = Math.sin(t * 2) * 0.08;
    light.current.intensity += ((mode === 'evolve' || mode === 'levelup' ? 8 : 2) - light.current.intensity) * k;
  });
  const Emi = ({ c = glow, i = 1.2 }) => <meshStandardMaterial color={c} emissive={c} emissiveIntensity={i} />;
  return <group>
    <pointLight ref={light} position={[0, 2, 2]} color={glow} distance={9} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><ringGeometry args={[0.9, 1.05, 48]} /><meshBasicMaterial color={glow} /></mesh>
    <group ref={r}>
      {[[-0.18, lL], [0.18, lR]].map(([x, ref]) => <group key={x} ref={ref} position={[x, 1, 0]}><mesh position={[0, -0.5, 0]}><capsuleGeometry args={[0.13, 0.6, 4, 8]} /><meshStandardMaterial color={suit} emissive={suit} emissiveIntensity={0.2} /></mesh></group>)}
      <mesh position={[0, 1.45, 0]}><boxGeometry args={[0.7, 0.8, 0.38]} /><meshStandardMaterial color={suit} emissive={suit} emissiveIntensity={0.25} /></mesh>
      <mesh position={[0, 1.5, 0.2]}><sphereGeometry args={[0.08, 16, 16]} /><Emi i={2} /></mesh>
      <group ref={head} position={[0, 2.05, 0]}>
        <mesh><sphereGeometry args={[0.27, 24, 24]} /><meshStandardMaterial {...ARMOR} /></mesh>
        <mesh position={[0, 0.02, 0.2]}><boxGeometry args={[0.36, 0.1, 0.12]} /><Emi i={2.5} /></mesh>
        {s >= 4 && <mesh position={[0, 0.3, 0]}><coneGeometry args={[0.07, 0.3, 6]} /><Emi /></mesh>}
      </group>
      {[[-0.46, aL, -1], [0.46, aR, 1]].map(([x, ref, sd]) => <group key={x} ref={ref} position={[x, 1.75, 0]}>
        <mesh position={[0, -0.4, 0]}><capsuleGeometry args={[0.09, 0.5, 4, 8]} /><meshStandardMaterial color={suit} emissive={suit} emissiveIntensity={0.2} /></mesh>
        {s >= 2 && <><mesh position={[0, 0.1, 0]} scale={[1, 0.7, 1]}><sphereGeometry args={[0.17, 12, 12]} /><meshStandardMaterial {...ARMOR} /></mesh>
          <mesh position={[0, -0.62, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.11, 0.025, 8, 16]} /><Emi /></mesh></>}</group>)}
      {s >= 2 && <group ref={orb} position={[0, 1.6, 0]}><mesh position={[1.1, 0, 0]}><sphereGeometry args={[0.1, 12, 12]} /><Emi i={2} /></mesh></group>}
      {s >= 3 && <>
        <mesh position={[0, 1.5, 0.22]}><boxGeometry args={[0.6, 0.5, 0.08]} /><meshStandardMaterial {...ARMOR} /></mesh>
        <mesh ref={ring} position={[0, 1.45, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.7, 0.02, 8, 48]} /><Emi /></mesh>
        <mesh position={[0, 1.15, -0.26]} rotation={[0.12, 0, 0]}><planeGeometry args={[0.7, 1.2]} /><meshStandardMaterial color="#1a1450" emissive={glow} emissiveIntensity={0.25} side={2} /></mesh></>}
      {s >= 4 && <mesh ref={aura} position={[0, 1.2, 0]}><sphereGeometry args={[1.5, 24, 24]} /><meshBasicMaterial color={glow} transparent opacity={0.08} side={2} depthWrite={false} /></mesh>}
      {s >= 5 && <group ref={wings} position={[0, 1.7, -0.3]}>{[-1, 1].map((sd) => <group key={sd} rotation={[0, sd * 0.5, 0]}>{[0, 1, 2].map((i) => <mesh key={i} position={[sd * (0.5 + i * 0.25), 0.4 - i * 0.3, 0]} rotation={[0, 0, sd * (-0.9 + i * 0.3)]}><boxGeometry args={[0.07, 1.2 - i * 0.2, 0.02]} /><Emi i={1.6} /></mesh>)}</group>)}</group>}
      {s >= 6 && <>
        <mesh ref={halo} position={[0, 2.65, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.3, 0.025, 8, 32]} /><Emi c="#ffc857" i={2.5} /></mesh>
        {[1.2, 1.5].map((rad, i) => <mesh key={rad} position={[0, 1.3, 0]} rotation={[0.6 * (i + 1), 0.4, 0]}><torusGeometry args={[rad, 0.012, 8, 64]} /><Emi c="#ffc857" /></mesh>)}</>}
    </group>
    <Sparkles count={10 + s * 14} scale={[3, 4, 3]} position={[0, 1.4, 0]} size={mode === 'evolve' ? 6 : 3} speed={mode === 'evolve' ? 2 : 0.5} color={glow} />
  </group>;
}
class Boundary extends Component {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? this.props.fallback : this.props.children; }
}
const Fallback = ({ level, stage, height }) => <div style={{ height, display: 'grid', placeItems: 'center', textAlign: 'center' }} role="img" aria-label={`Avatar stage ${stage}, level ${level}`}>
  <div><div style={{ font: '700 64px system-ui', color: '#9a6bff', textShadow: '0 0 22px #9a6bff' }}>{stage}</div><div className="m">3D view unavailable on this device. Level {level}.</div></div></div>;

export default function LevelAvatar({ level = 1, stage, mode = 'idle', color = '#3fb2ff', height = 420 }) {
  const s = stage ?? stageOf(level);
  const ok = useMemo(() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }, []);
  const fb = <Fallback level={level} stage={s} height={height} />;
  if (!ok) return fb;
  return <Boundary fallback={fb}><div style={{ height, position: 'relative', touchAction: 'pan-y' }}>
    <Canvas dpr={[1, 1.5]} gl={{ antialias: false, powerPreference: 'low-power', alpha: true }} camera={{ position: [0, 1.6, 5.2], fov: 40 }}>
      <Suspense fallback={null}><ambientLight intensity={0.5} /><Figure s={s} mode={mode} color={color} />
        <OrbitControls target={[0, 1.3, 0]} enableZoom={false} enablePan={false} autoRotate={mode === 'idle'} autoRotateSpeed={1.2} minPolarAngle={1.2} maxPolarAngle={1.8} /></Suspense>
    </Canvas></div></Boundary>;
}