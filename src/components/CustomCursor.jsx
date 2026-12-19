import React, { useEffect, useState, useRef } from 'react';

const CURSOR_STATE_MAP = {
  pointer: 'pointer',
  hover: 'pointer',
  view: 'view',
};

export default function CustomCursor() {
  const arrowRef = useRef(null);
  const ringRef = useRef(null);

  const [cursorState, setCursorState] = useState('default'); // 'default' | 'pointer' | 'view'
  const [isEnabled, setIsEnabled] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(any-pointer: fine)').matches
      : false
  );

  const cursorStateRef = useRef('default');
  const isVisibleRef = useRef(false);
  const isTouchRef = useRef(false);

  useEffect(() => {
    const pointerQuery = window.matchMedia('(any-pointer: fine)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updateEnabled = () => {
      const enabled = pointerQuery.matches;
      setIsEnabled(enabled);
      if (!enabled) {
        document.body.classList.remove('custom-cursor-active');
        isVisibleRef.current = false;
      }
    };

    pointerQuery.addEventListener('change', updateEnabled);

    if (!isEnabled) {
      document.body.classList.remove('custom-cursor-active');
      return () => {
        pointerQuery.removeEventListener('change', updateEnabled);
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
      if (arrowRef.current) arrowRef.current.style.opacity = opacity;
      if (ringRef.current) ringRef.current.style.opacity = opacity;
    };

    const showCursor = () => {
      if (isTouchRef.current) return;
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

      // Instant sync when reduced-motion is preferred; otherwise silky frame-rate-independent glide
      const alpha = motionQuery.matches ? 1 : 1 - Math.exp(-20 * dt);
      ringX += (mouseX - ringX) * alpha;
      ringY += (mouseY - ringY) * alpha;

      if (arrowRef.current) {
        arrowRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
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

    const handlePointerMove = (e) => {
      if (e.pointerType === 'touch') {
        isTouchRef.current = true;
        hideCursor();
        return;
      }

      isTouchRef.current = false;
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (!isVisibleRef.current) {
        ringX = mouseX;
        ringY = mouseY;
        if (arrowRef.current) {
          arrowRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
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

    const handleTouchStart = () => {
      isTouchRef.current = true;
      hideCursor();
    };

    const handlePointerDown = (e) => {
      if (e.pointerType === 'touch') return;
      if (arrowRef.current) arrowRef.current.dataset.pressed = 'true';
      if (ringRef.current) ringRef.current.dataset.pressed = 'true';
    };

    const handlePointerUp = () => {
      if (arrowRef.current) arrowRef.current.dataset.pressed = 'false';
      if (ringRef.current) ringRef.current.dataset.pressed = 'false';
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.documentElement.addEventListener('mouseleave', hideCursor);
    document.documentElement.addEventListener('mouseenter', showCursor);

    return () => {
      if (animFrameId !== null) cancelAnimationFrame(animFrameId);
      document.body.classList.remove('custom-cursor-active');
      pointerQuery.removeEventListener('change', updateEnabled);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('touchstart', handleTouchStart);
      document.documentElement.removeEventListener('mouseleave', hideCursor);
      document.documentElement.removeEventListener('mouseenter', showCursor);
    };
  }, [isEnabled]);

  if (!isEnabled) return null;

  const ringClasses = {
    default: 'w-8 h-8 border border-sky-400/35 bg-sky-400/5',
    pointer: 'w-11 h-11 border-[1.5px] border-sky-400/80 bg-sky-400/15 shadow-lg shadow-sky-500/20',
    view: 'w-16 h-16 border border-sky-300 bg-blue-600/95 shadow-xl shadow-blue-500/35',
  };

  return (
    <>
      {/* Smooth trailing outer halo / VIEW badge */}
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

      {/* Zero-lag custom precision arrow pointer */}
      <div
        ref={arrowRef}
        data-pressed="false"
        aria-hidden="true"
        className="group fixed top-0 left-0 pointer-events-none z-[9999] transition-opacity duration-150"
        style={{ willChange: 'transform', transform: 'translate3d(-100px, -100px, 0)', opacity: 0 }}
      >
        <div
          className={`-translate-x-[2px] -translate-y-[2px] transition-[transform,opacity] duration-150 ease-out group-data-[pressed=true]:scale-90 ${
            cursorState === 'view' ? 'opacity-0 scale-50' : 'opacity-100 scale-100'
          }`}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-[0_2px_8px_rgba(56,189,248,0.45)]"
          >
            <path
              d="M2.5 2.5L9.8 20.5L12.7 13.3L19.9 10.4L2.5 2.5Z"
              fill={cursorState === 'pointer' ? '#38BDF8' : '#F8FAFC'}
              stroke="#050814"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </>
  );
}
