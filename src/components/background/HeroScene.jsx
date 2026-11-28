import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { useIsMobile, usePageVisible, useReducedMotion } from '../../hooks/useEnvironment.js';

/** 8-point star outline (Rub el Hizb) as a THREE.Shape, optionally with a round hole. */
function starShape(R, holeR = 0) {
  const r = (R * Math.cos(Math.PI / 4)) / Math.cos(Math.PI / 8);
  const s = new THREE.Shape();
  for (let i = 0; i < 16; i++) {
    const rad = i % 2 === 0 ? R : r;
    const a = (i * Math.PI) / 8 + Math.PI / 2;
    const x = rad * Math.cos(a);
    const y = rad * Math.sin(a);
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  if (holeR) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
    s.holes.push(hole);
  }
  return s;
}

function starOutline(R) {
  const pts = starShape(R).getPoints();
  return new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p.x, p.y, 0)));
}

function GeometricStar({ position }) {
  const group = useRef();
  const outline = useRef();
  const ring = useRef();

  const geos = useMemo(() => {
    const extrude = { depth: 0.22, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 3, curveSegments: 48 };
    return {
      main: new THREE.ExtrudeGeometry(starShape(1.5, 0.62), extrude).center(),
      inner: new THREE.ExtrudeGeometry(starShape(0.5), { ...extrude, depth: 0.32 }).center(),
      outline: starOutline(2.15),
      small: new THREE.ExtrudeGeometry(starShape(0.13), { depth: 0.05, bevelEnabled: false }).center(),
    };
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    group.current.rotation.z += delta * 0.12;
    group.current.rotation.y = Math.sin(t * 0.3) * 0.35;
    group.current.rotation.x = Math.sin(t * 0.2) * 0.15;
    outline.current.rotation.z -= delta * 0.08;
    ring.current.rotation.z += delta * 0.05;
  });

  return (
    <group position={position}>
      <group ref={group}>
        <mesh geometry={geos.main}>
          <meshStandardMaterial color="#d4af37" metalness={0.55} roughness={0.28} emissive="#5a4410" emissiveIntensity={0.3} />
        </mesh>
        <mesh geometry={geos.inner} rotation-z={Math.PI / 8}>
          <meshStandardMaterial color="#0f6b4f" metalness={0.3} roughness={0.35} emissive="#0f6b4f" emissiveIntensity={0.45} />
        </mesh>
      </group>
      <lineLoop ref={outline} geometry={geos.outline}>
        <lineBasicMaterial color="#e2c45f" transparent opacity={0.55} />
      </lineLoop>
      <group ref={ring}>
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <mesh key={i} geometry={geos.small} position={[Math.cos(a) * 2.65, Math.sin(a) * 2.65, 0]}>
              <meshStandardMaterial color="#eed68c" emissive="#d4af37" emissiveIntensity={0.6} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

/** An octagonal hanging lantern (fanous) made of simple shapes, glowing from inside. */
function Lantern({ position, scale = 1, speed = 1.2, light = true }) {
  const glass = useMemo(() => new THREE.CylinderGeometry(0.17, 0.17, 0.5, 8, 1, true), []);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.175, 0.175, 0.5, 8)), []);
  return (
    <Float speed={speed} rotationIntensity={0.25} floatIntensity={0.9}>
      <group position={position} scale={scale}>
        <mesh position={[0, 1.15, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 1.6, 6]} />
          <meshBasicMaterial color="#8a6d1f" />
        </mesh>
        <mesh position={[0, 0.6, 0]}>
          <sphereGeometry args={[0.04, 12, 12]} />
          <meshStandardMaterial color="#d4af37" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.42, 0]}>
          <coneGeometry args={[0.24, 0.3, 8]} />
          <meshStandardMaterial color="#d4af37" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh geometry={glass}>
          <meshStandardMaterial
            color="#ffcf7a"
            emissive="#ffb648"
            emissiveIntensity={1.6}
            transparent
            opacity={0.88}
            side={THREE.DoubleSide}
          />
        </mesh>
        <lineSegments geometry={edges}>
          <lineBasicMaterial color="#b8932a" />
        </lineSegments>
        <mesh position={[0, -0.33, 0]} rotation-x={Math.PI}>
          <coneGeometry args={[0.18, 0.16, 8]} />
          <meshStandardMaterial color="#d4af37" metalness={0.6} roughness={0.3} />
        </mesh>
        {light ? <pointLight color="#ffb648" intensity={1.4} distance={3.5} decay={2} /> : null}
      </group>
    </Float>
  );
}

/** Landing-page hero: rotating geometric star, floating lanterns, stars and soft particles. */
export default function HeroScene() {
  const mobile = useIsMobile();
  const reduced = useReducedMotion();
  const visible = usePageVisible();

  return (
    <Canvas
      dpr={mobile ? [1, 1.5] : [1, 2]}
      camera={{ position: [0, 0, 7], fov: 45 }}
      frameloop={!visible ? 'never' : reduced ? 'demand' : 'always'}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 5]} intensity={1.6} color="#fff4dc" />
      <pointLight position={[-4, -2, 3]} intensity={2} color="#148a66" distance={12} />
      <Stars radius={60} depth={40} count={mobile ? 700 : 1600} factor={3} saturation={0} fade speed={reduced ? 0 : 0.4} />
      <GeometricStar position={mobile ? [0, 0.4, -1.5] : [3.1, 0.1, 0]} />
      {/* lanterns sit around the text, never behind it */}
      <Lantern position={mobile ? [-2.2, 3.6, -3] : [-0.4, 3.2, -3]} scale={0.75} speed={1.1} light={!mobile} />
      <Lantern position={[5.4, 2.3, -2.5]} scale={0.8} speed={1.4} light={!mobile} />
      <Lantern position={mobile ? [2.3, 3.4, -3.5] : [-6.6, 2.9, -5]} scale={0.7} speed={0.9} light={false} />
      {!mobile ? <Lantern position={[0.9, -2.7, -2]} scale={0.6} speed={1.6} light={false} /> : null}
      <Sparkles count={mobile ? 40 : 90} scale={[12, 7, 4]} size={2.4} speed={reduced ? 0 : 0.3} color="#e2c45f" opacity={0.8} />
    </Canvas>
  );
}
