import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Stars } from '@react-three/drei';
import { useRef } from 'react';
function Crystal({ level }) {
  const a = useRef(), b = useRef(), g = useRef(), col = `hsl(${200 + level * 8},90%,60%)`;
  useFrame((s, dt) => {
    a.current.rotation.y += dt * .4; a.current.rotation.x += dt * .2; b.current.rotation.z += dt * .6;
    g.current.position.x += (s.pointer.x * .6 - g.current.position.x) * .05; g.current.position.y += (s.pointer.y * .4 - g.current.position.y) * .05;
  });
  return <group ref={g}><Float speed={2} floatIntensity={1.5}><group position={[2.4, 0, 0]}>
    <mesh ref={a}><icosahedronGeometry args={[1.2, 1]} /><meshStandardMaterial color={col} wireframe emissive={col} emissiveIntensity={1.4} /></mesh>
    <mesh ref={b} rotation={[1.2, 0, 0]}><torusGeometry args={[2, .025, 16, 120]} /><meshBasicMaterial color="#9a6bff" /></mesh>
    <mesh><sphereGeometry args={[.45, 32, 32]} /><meshBasicMaterial color={col} /></mesh>
  </group></Float></group>;
}
export default function Scene({ level }) {
  return <Canvas camera={{ position: [0, 0, 6] }} dpr={[1, 2]} style={{ position: 'fixed', inset: 0, zIndex: 0 }}>
    <ambientLight intensity={.4} /><pointLight position={[5, 5, 5]} /><Stars radius={80} depth={50} count={3000} factor={4} fade speed={1} /><Crystal level={level} /></Canvas>;
}
