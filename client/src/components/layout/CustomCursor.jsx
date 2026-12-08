import { useEffect, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

const INTERACTIVE = 'a, button, [role="button"], input, select, textarea, label, summary';

/** Dot + trailing ring. Pointer-events none, native cursor stays visible, only on fine-pointer (mouse) devices. */
export default function CustomCursor() {
  const reduce = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [hover, setHover] = useState(false);
  const [down, setDown] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 380, damping: 30, mass: 0.4 });
  const ry = useSpring(y, { stiffness: 380, damping: 30, mass: 0.4 });

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)');
    const update = () => setEnabled(mq.matches && !reduce);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [reduce]);

  useEffect(() => {
    if (!enabled) return undefined;
    const move = (e) => { x.set(e.clientX); y.set(e.clientY); setHover(!!e.target.closest?.(INTERACTIVE)); };
    const d = () => setDown(true); const u = () => setDown(false);
    window.addEventListener('mousemove', move, { passive: true });
    window.addEventListener('mousedown', d); window.addEventListener('mouseup', u);
    return () => { window.removeEventListener('mousemove', move); window.removeEventListener('mousedown', d); window.removeEventListener('mouseup', u); };
  }, [enabled, x, y]);

  if (!enabled) return null;
  return (
    <div aria-hidden="true">
      <motion.div className="cursor-ring border border-indigo-300/60" style={{ x: rx, y: ry, translateX: '-50%', translateY: '-50%', width: 36, height: 36, boxShadow: '0 0 24px rgba(129,140,248,.35)' }}
        animate={{ scale: down ? 0.8 : hover ? 1.6 : 1, backgroundColor: hover ? 'rgba(129,140,248,.12)' : 'rgba(129,140,248,0)' }} transition={{ duration: 0.15 }} />
      <motion.div className="cursor-dot bg-indigo-300" style={{ x, y, translateX: '-50%', translateY: '-50%', width: 6, height: 6 }} />
    </div>
  );
}
