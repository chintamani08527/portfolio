import React, { useEffect, useState, useRef } from 'react';

const CURSOR_STATE_MAP = {
  pointer: 'pointer',
  hover: 'pointer',
  view: 'view',
};

export default function CustomCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  const [cursorState, setCursorState] = useState('default'); // 'default' | 'pointer' | 'view'
  const [isEnabled, setIsEnabled] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(pointer: fine) and (hover: hover)').matches &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const cursorStateRef = useRef('default');
  const isVisibleRef = useRef(false);

  useEffect(() => {
    const pointerQuery = window.matchMedia('(pointer: fine) and (hover: hover)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updateEnabled = () => {
      const enabled = pointerQuery.matches && !motionQuery.matches;
      setIsEnabled(enabled);
      if (!enabled) {
        document.body.classList.remove('custom-cursor-active');
        isVisibleRef.current = false;
      }
    };

    pointerQuery.addEventListener('change', updateEnabled);
    motionQuery.addEventListener('change', updateEnabled);

    if (!isEnabled) {
      document.body.classList.remove('custom-cursor-active');
      return () => {
        pointerQuery.removeEventListener('change', updateEnabled);
        motionQuery.removeEventListener('change', updateEnabled);
      };
    }

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let lastTime = performance.now();
    let animFrameId = null;

    const setElementsVisible = (visible) => {
      const opacity = visible ? '1' : '0';
      if (ringRef.current) ringRef.current.style.opacity = opacity;
      if (dotRef.current) dotRef.current.style.opacity = opacity;
    };

    const showCursor = () => {
      if (!isVisibleRef.current) {
        isVisibleRef.current = true;
        document.body.classList.add('custom-cursor-active');
        setElementsVisible(true);
      }
    };

    const hideCursor = () => {
      if (isVisibleRef.current) {
        isVisibleRef.current = false;
        document.body.classList.remove('custom-cursor-active');
        setElementsVisible(false);
      }
    };

    const resolveCursorState = (target) => {
      if (!(target instanceof Element)) return 'default';

      const customTarget = target.closest('[data-cursor]');
      if (customTarget) {
        const attr = customTarget.getAttribute('data-cursor');
        return CURSOR_STATE_MAP[attr] || 'pointer';
      }

      if (
        target.closest('a, button, [role="button"], input, select, textarea, label, .cursor-pointer')
      ) {
        return 'pointer';
      }

      return 'default';
    };

    const render = (now) => {
      animFrameId = null;
      if (!isVisibleRef.current) return;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Frame-rate-independent exponential smoothing for silky glide on 60Hz–240Hz displays
      const alpha = 1 - Math.exp(-18 * dt);
      ringX += (mouseX - ringX) * alpha;
      ringY += (mouseY - ringY) * alpha;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }

      const dx = Math.abs(mouseX - ringX);
      const dy = Math.abs(mouseY - ringY);
      if (dx > 0.05 || dy > 0.05) {
        animFrameId = requestAnimationFrame(render);
      } else {
        ringX = mouseX;
        ringY = mouseY;
        if (ringRef.current) {
          ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
        }
      }
    };

    const scheduleRender = () => {
      if (animFrameId === null) {
        lastTime = performance.now();
        animFrameId = requestAnimationFrame(render);
      }
    };

    const handleMouseMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (!isVisibleRef.current) {
        ringX = mouseX;
        ringY = mouseY;
        if (dotRef.current) {
          dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
        }
        if (ringRef.current) {
          ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
        }
        showCursor();
      }

      scheduleRender();

      const nextState = resolveCursorState(e.target);
      if (nextState !== cursorStateRef.current) {
        cursorStateRef.current = nextState;
        setCursorState(nextState);
      }
    };

    const handleMouseDown = () => {
      if (ringRef.current) ringRef.current.dataset.pressed = 'true';
      if (dotRef.current) dotRef.current.dataset.pressed = 'true';
    };

    const handleMouseUp = () => {
      if (ringRef.current) ringRef.current.dataset.pressed = 'false';
      if (dotRef.current) dotRef.current.dataset.pressed = 'false';
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    window.addEventListener('mouseup', handleMouseUp, { passive: true });
    document.documentElement.addEventListener('mouseleave', hideCursor);
    document.documentElement.addEventListener('mouseenter', showCursor);

    return () => {
      if (animFrameId !== null) cancelAnimationFrame(animFrameId);
      document.body.classList.remove('custom-cursor-active');
      pointerQuery.removeEventListener('change', updateEnabled);
      motionQuery.removeEventListener('change', updateEnabled);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.documentElement.removeEventListener('mouseleave', hideCursor);
      document.documentElement.removeEventListener('mouseenter', showCursor);
    };
  }, [isEnabled]);

  if (!isEnabled) return null;

  const ringClasses = {
    default: 'w-7 h-7 border border-sky-400/60 bg-sky-400/5',
    pointer: 'w-11 h-11 border-[1.5px] border-sky-400 bg-sky-400/15 shadow-lg shadow-sky-500/20',
    view: 'w-16 h-16 border border-sky-300 bg-blue-600/90 shadow-xl shadow-blue-500/35',
  };

  return (
    <>
      {/* Smooth trailing outer ring */}
      <div
        ref={ringRef}
        data-pressed="false"
        aria-hidden="true"
        className="group fixed top-0 left-0 pointer-events-none z-[9999] transition-opacity duration-150"
        style={{ willChange: 'transform', transform: 'translate3d(-100px, -100px, 0)', opacity: 0 }}
      >
        <div
          className={`-translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center transition-[width,height,background-color,border-color,transform] duration-200 ease-out group-data-[pressed=true]:scale-75 ${ringClasses[cursorState]}`}
        >
          {cursorState === 'view' && (
            <span className="font-mono text-white uppercase text-[10px] font-bold tracking-widest select-none">
              VIEW
            </span>
          )}
        </div>
      </div>

      {/* Zero-lag inner precision dot */}
      <div
        ref={dotRef}
        data-pressed="false"
        aria-hidden="true"
        className="group fixed top-0 left-0 pointer-events-none z-[9999] transition-opacity duration-150"
        style={{ willChange: 'transform', transform: 'translate3d(-100px, -100px, 0)', opacity: 0 }}
      >
        <div
          className={`-translate-x-1/2 -translate-y-1/2 rounded-full transition-[width,height,opacity,transform] duration-150 ease-out group-data-[pressed=true]:scale-125 ${
            cursorState === 'view'
              ? 'w-0 h-0 opacity-0'
              : cursorState === 'pointer'
              ? 'w-2 h-2 bg-white opacity-100 shadow-sm shadow-sky-400'
              : 'w-1.5 h-1.5 bg-sky-400 opacity-100'
          }`}
        />
      </div>
    </>
  );
}
