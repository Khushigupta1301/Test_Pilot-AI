import { useEffect, useState } from 'react';

// Animates a number from 0 to `target`. Skips the animation for reduced motion.
export function useCountUp(target, { duration = 900, disabled = false } = {}) {
  const [value, setValue] = useState(disabled ? target : 0);

  useEffect(() => {
    if (target === null || target === undefined) return undefined;
    if (disabled) {
      setValue(target);
      return undefined;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, disabled]);

  return value;
}
