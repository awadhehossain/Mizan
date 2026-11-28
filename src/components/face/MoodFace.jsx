import { Canvas } from '@react-three/fiber';
import { useIsMobile, usePageVisible, useReducedMotion } from '../../hooks/useEnvironment.js';
import FaceModel from './FaceModel.jsx';

/**
 * The 3D canvas for the mood face. Lazy-loaded by MoodPanel so Three.js only downloads
 * when the dashboard is opened.
 *  - Lower pixel ratio + fewer particles on mobile
 *  - Rendering pauses while the tab is hidden
 *  - Reduced motion: no idle animation; frames are drawn only when the mood changes
 */
export default function MoodFace({ score, height = 250 }) {
  const reduced = useReducedMotion();
  const mobile = useIsMobile();
  const visible = usePageVisible();

  return (
    <div style={{ height }} className="w-full">
      <Canvas
        dpr={mobile ? [1, 1.5] : [1, 2]}
        camera={{ position: [0, 0, 4], fov: 38 }}
        frameloop={!visible ? 'never' : reduced ? 'demand' : 'always'}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
        aria-hidden="true"
      >
        <ambientLight intensity={0.65} />
        <directionalLight position={[2.5, 3, 4]} intensity={1.7} />
        <directionalLight position={[-3, -1.5, -2]} intensity={0.6} color="#7fb3ff" />
        <pointLight position={[0, -2, 2]} intensity={0.5} color="#ffd27a" />
        <FaceModel score={score} reducedMotion={reduced} sparkleCount={mobile ? 18 : 36} />
      </Canvas>
    </div>
  );
}
