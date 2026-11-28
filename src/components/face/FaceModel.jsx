import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { expressionFromScore } from '../../lib/mood.js';

/**
 * A stylised emoji face built only from Three.js primitives (no model files):
 * sphere head, ellipsoid eyes, capsule eyebrows, a tube mouth that bends along a curve,
 * blush cheeks, a tear (very sad) and a golden halo + sparkles (radiant).
 *
 * Every frame the displayed score eases toward the real score (THREE.MathUtils.damp),
 * and all features are recomputed from it — so expressions morph smoothly, never jump.
 */

const R = 1; // head radius

// Skin tint: cool grey-blue (sad) → soft yellow (neutral) → warm gold (radiant)
const COOL = new THREE.Color('#8397ae');
const MID = new THREE.Color('#f3cd58');
const WARM = new THREE.Color('#f6ab2a');

function tintColor(t, out) {
  return t < 0.5 ? out.copy(COOL).lerp(MID, t / 0.5) : out.copy(MID).lerp(WARM, (t - 0.5) / 0.5);
}

/** A point on the head's surface above (x, y), so features follow the sphere's curve. */
function surfacePoint(x, y, lift = 0, target = new THREE.Vector3()) {
  return target.set(x, y, Math.sqrt(Math.max(R * R - x * x - y * y, 0)) + lift);
}

const MOUTH_Y = -0.36;

/** curve: −1 frown … +1 smile. The mouth is a tube along a parabola drawn on the sphere. */
function mouthGeometry(curve, width, thickness) {
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const u = (i / 20) * 2 - 1; // −1 … 1 across the mouth
    const y = MOUTH_Y + curve * 0.04 - curve * 0.17 * (1 - u * u);
    pts.push(surfacePoint(u * width, y, 0, new THREE.Vector3()));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, thickness, 10, false);
}

function useGlowTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,220,130,1)');
    grd.addColorStop(0.45, 'rgba(255,196,80,0.42)');
    grd.addColorStop(1, 'rgba(255,170,40,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

const EYE_X = 0.32;
const EYE_Y = 0.16;
const BROW_Y = 0.43;

export default function FaceModel({ score = 0, reducedMotion = false, sparkleCount = 36 }) {
  const invalidate = useThree((s) => s.invalidate);
  const group = useRef();
  const headMat = useRef();
  const eyes = [useRef(), useRef()];
  const brows = [useRef(), useRef()];
  const cheeks = [useRef(), useRef()];
  const mouth = useRef();
  const caps = [useRef(), useRef()];
  const tear = useRef();
  const tearMat = useRef();
  const halo = useRef();
  const cheekMats = [useRef(), useRef()];

  const shown = useRef(score); // the eased score actually drawn
  // Infinity (not NaN) so the very first frame always builds the mouth: any NaN comparison is false.
  const lastMouth = useRef({ curve: Infinity, width: Infinity });
  const blink = useRef({ wait: 2 + Math.random() * 2, t: 0 });
  const pointer = useRef({ x: 0, y: 0 });
  const tmp = useMemo(() => ({ color: new THREE.Color(), v: new THREE.Vector3() }), []);
  const glowTex = useGlowTexture();

  const browGeo = useMemo(() => new THREE.CapsuleGeometry(0.028, 0.17, 4, 12).rotateZ(Math.PI / 2), []);
  const initialMouth = useMemo(() => mouthGeometry(0, 0.3, 0.038), []);

  // In "demand" mode (reduced motion) draw a new frame whenever the score changes.
  useEffect(() => invalidate(), [score, invalidate]);

  // Eyes follow the cursor anywhere on the page — desktop (fine pointer) only.
  useEffect(() => {
    if (reducedMotion || !window.matchMedia?.('(pointer: fine)').matches) return undefined;
    const onMove = (e) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion]);

  // Cheeks face outward from the head's centre.
  useEffect(() => {
    cheeks.forEach((c, i) => {
      const side = i === 0 ? -1 : 1;
      surfacePoint(side * 0.55, -0.14, 0.004, c.current.position);
      c.current.lookAt(c.current.position.clone().multiplyScalar(2));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      mouth.current?.geometry?.dispose();
      browGeo.dispose();
      glowTex.dispose();
    },
    [browGeo, glowTex],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;
    shown.current = reducedMotion ? score : THREE.MathUtils.damp(shown.current, score, 3.2, dt);
    const e = expressionFromScore(shown.current);
    const joy = Math.max(0, e.mouthCurve);
    const sad = Math.max(0, -e.mouthCurve);

    // --- skin colour and inner glow
    tintColor(e.tint, tmp.color);
    headMat.current.color.copy(tmp.color);
    headMat.current.emissive.copy(tmp.color);
    headMat.current.emissiveIntensity = 0.05 + e.glow * 0.32;

    // --- mouth: rebuild the tube only when its shape actually changed
    const curve = e.mouthCurve;
    const width = 0.3 + 0.12 * joy - 0.04 * sad;
    const thickness = 0.036 + 0.014 * joy;
    if (Math.abs(curve - lastMouth.current.curve) > 0.003 || Math.abs(width - lastMouth.current.width) > 0.002) {
      const old = mouth.current.geometry;
      mouth.current.geometry = mouthGeometry(curve, width, thickness);
      old.dispose();
      const yEnd = MOUTH_Y + curve * 0.04;
      caps.forEach((c, i) => {
        surfacePoint((i === 0 ? -1 : 1) * width, yEnd, 0, c.current.position);
        c.current.scale.setScalar(thickness);
      });
      lastMouth.current = { curve, width };
    }

    // --- blinking (a quick close-open every few seconds)
    let lid = 1;
    if (!reducedMotion) {
      const b = blink.current;
      b.wait -= dt;
      if (b.wait <= 0) {
        b.t += dt;
        const p = b.t / 0.16;
        lid = p < 1 ? 0.1 + 0.9 * Math.abs(Math.cos(p * Math.PI)) : 1;
        if (p >= 1) {
          b.t = 0;
          b.wait = 2.4 + Math.random() * 3.2;
        }
      }
    }

    // --- eyes: openness (droopy when sad, smiling squint when radiant) + look at the cursor
    const px = pointer.current.x;
    const py = pointer.current.y;
    eyes.forEach((eye, i) => {
      const side = i === 0 ? -1 : 1;
      surfacePoint(side * EYE_X + px * 0.03, EYE_Y + py * 0.025 - sad * 0.02, -0.035, eye.current.position);
      eye.current.scale.set(1, Math.max(0.08, 1.3 * e.eyeOpen * lid), 0.55);
    });

    // --- eyebrows: the inner ends rise when sad/worried; relaxed arch when happy
    brows.forEach((brow, i) => {
      const side = i === 0 ? -1 : 1;
      surfacePoint(side * EYE_X, BROW_Y + e.browLift, 0.01, brow.current.position);
      brow.current.rotation.z = -side * e.browTilt;
    });

    // --- cheeks
    cheekMats.forEach((m) => (m.current.opacity = e.blush * 0.6));

    // --- tear slides down slowly when very sad
    tearMat.current.opacity = e.tear * 0.9;
    tear.current.visible = e.tear > 0.01;
    if (tear.current.visible) {
      const slide = reducedMotion ? 0.08 : ((t * 0.22) % 0.32);
      surfacePoint(-EYE_X - 0.04, EYE_Y - 0.16 - slide, 0.02, tear.current.position);
    }

    // --- halo
    halo.current.material.opacity = e.glow * 0.85;
    const pulse = reducedMotion ? 1 : 1 + Math.sin(t * 2) * 0.04;
    halo.current.scale.setScalar(3.3 * pulse);

    // --- whole head: gentle float + sway, droop when sad, turn toward the cursor
    const bob = reducedMotion ? 0 : Math.sin(t * 1.3) * 0.05 * (1 - sad * 0.6);
    group.current.position.y = bob;
    const swayY = reducedMotion ? 0 : Math.sin(t * 0.45) * 0.09;
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, swayY + px * 0.32, 4, dt);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, sad * 0.2 - py * 0.16, 4, dt);
    group.current.rotation.z = THREE.MathUtils.damp(group.current.rotation.z, reducedMotion ? 0 : Math.sin(t * 0.6) * 0.03, 4, dt);
  });

  const featureColor = '#2a1d10';

  return (
    <>
      <sprite ref={halo} position={[0, 0, -0.6]} scale={3.3}>
        <spriteMaterial map={glowTex} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      {score >= 0.85 && !reducedMotion ? (
        <Sparkles count={sparkleCount} scale={[3.4, 3.4, 1.6]} size={3.2} speed={0.35} color="#ffd27a" opacity={0.95} />
      ) : null}

      <group ref={group}>
        {/* head */}
        <mesh>
          <sphereGeometry args={[R, 64, 64]} />
          <meshStandardMaterial ref={headMat} roughness={0.42} metalness={0.04} color={MID} emissive={MID} emissiveIntensity={0.05} />
        </mesh>

        {/* eyes (with a little highlight each) */}
        {eyes.map((ref, i) => (
          <mesh key={`eye-${i}`} ref={ref}>
            <sphereGeometry args={[0.1, 32, 32]} />
            <meshStandardMaterial color={featureColor} roughness={0.25} />
            <mesh position={[0.035, 0.045, 0.085]}>
              <sphereGeometry args={[0.026, 16, 16]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </mesh>
        ))}

        {/* eyebrows */}
        {brows.map((ref, i) => (
          <mesh key={`brow-${i}`} ref={ref} geometry={browGeo}>
            <meshStandardMaterial color={featureColor} roughness={0.5} />
          </mesh>
        ))}

        {/* mouth + rounded ends */}
        <mesh ref={mouth} geometry={initialMouth}>
          <meshStandardMaterial color="#5a2414" roughness={0.45} />
        </mesh>
        {caps.map((ref, i) => (
          <mesh key={`cap-${i}`} ref={ref}>
            <sphereGeometry args={[1, 16, 16]} />
            <meshStandardMaterial color="#5a2414" roughness={0.45} />
          </mesh>
        ))}

        {/* cheeks */}
        {cheeks.map((ref, i) => (
          <mesh key={`cheek-${i}`} ref={ref}>
            <circleGeometry args={[0.12, 32]} />
            <meshBasicMaterial ref={cheekMats[i]} color="#ff7d8c" transparent opacity={0} depthWrite={false} />
          </mesh>
        ))}

        {/* tear */}
        <mesh ref={tear} scale={[0.8, 1.25, 0.6]} visible={false}>
          <sphereGeometry args={[0.05, 20, 20]} />
          <meshStandardMaterial ref={tearMat} color="#7cc8ff" roughness={0.1} transparent opacity={0} />
        </mesh>
      </group>
    </>
  );
}
