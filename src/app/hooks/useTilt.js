import { useEffect, useRef } from 'react';

/**
 * Mouse-tracked 3D tilt. Applies a perspective transform on the target element
 * and exposes CSS variables `--tilt-x`, `--tilt-y` and `--tilt-glow-x/y` for
 * children to use (e.g. moving highlights).
 */
export function useTilt({
  max = 14,
  perspective = 1200,
  scale = 1.02,
  reset = true,
  damping = 0.12,
} = {}) {
  const ref = useRef(null);
  const targetRot = useRef({ x: 0, y: 0 });
  const currentRot = useRef({ x: 0, y: 0 });
  const rafId = useRef(null);
  const inside = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const tick = () => {
      currentRot.current.x += (targetRot.current.x - currentRot.current.x) * damping;
      currentRot.current.y += (targetRot.current.y - currentRot.current.y) * damping;

      const s = inside.current ? scale : 1;
      node.style.transform = `perspective(${perspective}px) rotateX(${currentRot.current.x.toFixed(
        2
      )}deg) rotateY(${currentRot.current.y.toFixed(2)}deg) scale(${s})`;

      if (
        Math.abs(targetRot.current.x - currentRot.current.x) > 0.01 ||
        Math.abs(targetRot.current.y - currentRot.current.y) > 0.01 ||
        inside.current
      ) {
        rafId.current = requestAnimationFrame(tick);
      } else {
        rafId.current = null;
      }
    };

    const handleMove = (event) => {
      const rect = node.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      targetRot.current.y = (px - 0.5) * 2 * max;
      targetRot.current.x = -(py - 0.5) * 2 * max;
      node.style.setProperty('--tilt-glow-x', `${px * 100}%`);
      node.style.setProperty('--tilt-glow-y', `${py * 100}%`);
      if (!rafId.current) rafId.current = requestAnimationFrame(tick);
    };

    const handleEnter = () => {
      inside.current = true;
      if (!rafId.current) rafId.current = requestAnimationFrame(tick);
    };

    const handleLeave = () => {
      inside.current = false;
      if (reset) {
        targetRot.current.x = 0;
        targetRot.current.y = 0;
      }
      if (!rafId.current) rafId.current = requestAnimationFrame(tick);
    };

    node.addEventListener('mousemove', handleMove);
    node.addEventListener('mouseenter', handleEnter);
    node.addEventListener('mouseleave', handleLeave);

    return () => {
      node.removeEventListener('mousemove', handleMove);
      node.removeEventListener('mouseenter', handleEnter);
      node.removeEventListener('mouseleave', handleLeave);
      if (rafId.current) cancelAnimationFrame(rafId.current);
    };
  }, [max, perspective, scale, reset, damping]);

  return ref;
}
