import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  OrbitControls,
  useAnimations,
  useGLTF,
} from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";

function MarcusModel({ isWalking, level }) {
  const group = useRef();

  // The idle GLB supplies the visible character mesh and skeleton.
  const idleModel = useGLTF("/models/marcus-idle.glb");

  // The walk GLB supplies the compatible Walk animation clip.
  const walkModel = useGLTF("/models/marcus-walk.glb");

  // Clone the skinned character so Three.js can animate it safely.
  const character = useMemo(
    () => SkeletonUtils.clone(idleModel.scene),
    [idleModel.scene]
  );

  // The uploaded files contain clips named exactly "Idle" and "Walk".
  const clips = useMemo(
    () => [...idleModel.animations, ...walkModel.animations],
    [idleModel.animations, walkModel.animations]
  );

  const { actions } = useAnimations(clips, group);

  useEffect(() => {
    const next = isWalking ? actions.Walk : actions.Idle;
    const previous = isWalking ? actions.Idle : actions.Walk;

    if (!next) {
      console.warn(
        `Marcus animation not found. Available actions: ${Object.keys(actions).join(", ")}`
      );
      return;
    }

    previous?.fadeOut(0.2);
    next.reset().fadeIn(0.2).play();

    return () => {
      next.fadeOut(0.15);
    };
  }, [isWalking, actions]);

  // Keep the model scale consistent for now. Level-based visual evolution
  // (clothes, armor, accessories) can be added as separate model assets later.
  const modelScale = 1.5;

  return (
    <group ref={group} dispose={null}>
      <primitive
        object={character}
        scale={modelScale}
        position={[0, -1, 0]}
      />
    </group>
  );
}

export default function SoloCharacter({ level = 1 }) {
  const [isWalking, setIsWalking] = useState(false);

  return (
    <section className="solo-character">
      <div className="solo-character__header">
        <div>
          <h3>My Character</h3>
          <p>Level {level} · Marcus</p>
        </div>

        <div className="solo-character__controls">
          <button
            type="button"
            className={!isWalking ? "is-active" : ""}
            onClick={() => setIsWalking(false)}
          >
            Idle
          </button>
          <button
            type="button"
            className={isWalking ? "is-active" : ""}
            onClick={() => setIsWalking(true)}
          >
            Walk
          </button>
        </div>
      </div>

      <div className="solo-character__canvas">
        <Canvas
          camera={{ position: [0, 1.3, 4.5], fov: 35 }}
          dpr={[1, 1.5]}
        >
          <ambientLight intensity={1.1} />
          <directionalLight position={[3, 5, 4]} intensity={2} />
          <Environment preset="city" />

          <Suspense fallback={null}>
            <MarcusModel isWalking={isWalking} level={level} />
            <ContactShadows
              position={[0, -1, 0]}
              opacity={0.45}
              scale={5}
              blur={2}
            />
          </Suspense>

          <OrbitControls
            enablePan={false}
            minDistance={2.5}
            maxDistance={7}
            target={[0, 0.5, 0]}
          />
        </Canvas>
      </div>
    </section>
  );
}

useGLTF.preload("/models/marcus-idle.glb");
useGLTF.preload("/models/marcus-walk.glb");
