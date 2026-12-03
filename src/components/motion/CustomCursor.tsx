import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

export const CustomCursor: React.FC = () => {
  const { pathname } = useLocation();
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const [isPointerDown, setIsPointerDown] = useState(false);
  const [isHoverInteractive, setIsHoverInteractive] = useState(false);

  useEffect(() => {
    if (pathname.startsWith('/admin')) {
      setEnabled(false);
      return;
    }
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setEnabled(fine && !reduced && window.innerWidth >= 1024);
  }, [pathname]);

  useEffect(() => {
    if (!enabled) return;

    let mouseX = -100;
    let mouseY = -100;
    let currX = -100;
    let currY = -100;
    let rafId = 0;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) setVisible(true);

      const target = e.target as HTMLElement | null;
      const cursorEl = target?.closest<HTMLElement>('[data-cursor]');
      const customLabel = cursorEl?.getAttribute('data-cursor') ?? null;
      setLabel(customLabel);

      const interactive = Boolean(
        target?.closest('a, button, input, select, textarea, [role="button"]')
      );
      setIsHoverInteractive(interactive);
    };

    const onLeave = () => setVisible(false);
    const onDown = () => setIsPointerDown(true);
    const onUp = () => setIsPointerDown(false);

    const loop = () => {
      currX += (mouseX - currX) * 0.22;
      currY += (mouseY - currY) * 0.22;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${currX}px, ${currY}px, 0)`;
      }
      rafId = window.requestAnimationFrame(loop);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
    };
  }, [enabled, visible]);

  if (!enabled || !visible) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[90] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200"
      style={{ willChange: 'transform' }}
    >
      {label ? (
        <div
          className={`flex items-center justify-center rounded-full bg-[#0E0E0E] px-3.5 py-1.5 text-[10px] font-bold tracking-[0.16em] text-white uppercase shadow-md ring-1 ring-white/20 transition-transform duration-200 ${
            isPointerDown ? 'scale-90' : 'scale-100'
          }`}
        >
          {label}
        </div>
      ) : (
        <div
          className={`rounded-full border transition-all duration-200 ${
            isHoverInteractive
              ? 'h-7 w-7 border-[#FF2C2C] bg-[#FF2C2C]/20'
              : 'h-3 w-3 border-white/75 bg-white/75'
          } ${isPointerDown ? 'scale-75' : 'scale-100'}`}
        />
      )}
    </div>
  );
};
