import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotion } from '../../hooks/useEnvironment.js';
import StarIcon from '../ui/StarIcon.jsx';
import { CrescentIcon } from '../ui/Icons.jsx';

const PIECES = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const dist = 120 + (i % 3) * 45;
  return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, rotate: (i % 2 ? 1 : -1) * 180, crescent: i % 4 === 0 };
});

/** A short, silent burst of stars and crescents when a goal is completed. */
export default function Celebration({ message, onDone }) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, [message, onDone]);

  return (
    <AnimatePresence>
      {message ? (
        <motion.div
          className="no-print pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="status"
          aria-live="assertive"
        >
          {!reduced
            ? PIECES.map((p, i) => (
                <motion.span
                  key={i}
                  className="absolute text-gold-400"
                  initial={{ x: 0, y: 0, scale: 0.2, opacity: 1, rotate: 0 }}
                  animate={{ x: p.x, y: p.y, scale: 1, opacity: 0, rotate: p.rotate }}
                  transition={{ duration: 1.6, ease: 'easeOut', delay: (i % 3) * 0.05 }}
                >
                  {p.crescent ? <CrescentIcon className="h-6 w-6" /> : <StarIcon filled className="h-6 w-6" />}
                </motion.span>
              ))
            : null}
          <motion.div
            initial={{ scale: 0.85, y: 10 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            className="rounded-3xl border border-gold-500/60 bg-navy-900/95 px-8 py-5 text-center text-ivory-50 shadow-2xl"
          >
            <StarIcon filled className="mx-auto mb-2 h-8 w-8 text-gold-400" />
            <p className="font-display text-lg text-gold-300">{message}</p>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
