import { useEffect, useRef } from 'react';
import {
  mountFlutedGlassEngine,
  type CoverPosterData,
  type FlutedGlassController,
} from '../lib/webglFlutedGlass';

export interface HeroCoverProps {
  isActive: boolean;
  isSumi: boolean;
  posterData: CoverPosterData;
  breathSignal?: number;
  onEnterHoldings: () => void;
}

export default function HeroCover({
  isActive,
  isSumi,
  posterData,
  breathSignal = 0,
  onEnterHoldings,
}: HeroCoverProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<FlutedGlassController | null>(null);
  const initialPropsRef = useRef({ isActive, isSumi, posterData });
  const onEnterRef = useRef(onEnterHoldings);
  onEnterRef.current = onEnterHoldings;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { isActive: initActive, isSumi: initSumi, posterData: initData } = initialPropsRef.current;
    const controller = mountFlutedGlassEngine(canvas, {
      isSumi: initSumi,
      posterData: initData,
    });
    controller.setActive(initActive);
    controllerRef.current = controller;
    return () => {
      controller.destroy();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setTheme(isSumi);
  }, [isSumi]);

  useEffect(() => {
    controllerRef.current?.updatePoster(posterData);
  }, [posterData]);

  useEffect(() => {
    controllerRef.current?.setActive(isActive);
  }, [isActive]);

  useEffect(() => {
    if (breathSignal > 0) {
      controllerRef.current?.triggerBreath();
    }
  }, [breathSignal]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!isActive) return;
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      const normX = e.clientX / w;
      const normY = 1.0 - e.clientY / h;
      controllerRef.current?.setPointer(normX, normY);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!isActive) return;
      if (e.target === canvasRef.current) {
        controllerRef.current?.setPointerDown(true);
      }
    };

    const handlePointerUp = () => {
      controllerRef.current?.setPointerDown(false);
    };

    const handlePointerLeave = () => {
      controllerRef.current?.setPointerInside(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isActive) return;
      if (e.code === 'Space' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
        e.preventDefault();
        controllerRef.current?.triggerBreath();
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isActive]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const handleWheel = (e: WheelEvent) => {
      if (isActive && e.deltaY > 28) {
        e.preventDefault();
        onEnterRef.current();
      }
    };
    stage.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      stage.removeEventListener('wheel', handleWheel);
    };
  }, [isActive]);

  const handleBreathClick = () => {
    controllerRef.current?.triggerBreath();
  };

  return (
    <div ref={stageRef} style={{ position: 'relative', width: '100%', height: '100%' }}>
      <canvas id="hero-gl" ref={canvasRef} />

      <div className="cover-cta-wrap">
        <button
          id="btn-enter-works"
          className="primary-btn"
          type="button"
          onClick={onEnterHoldings}
        >
          <span>ENTER HOLDINGS INDEX</span>
          <span aria-hidden="true">→</span>
        </button>
        <div className="micro-caption">往下滾動或點擊進入資產索引</div>
      </div>

      <footer className="cover-footer">
        <button
          id="btn-breath"
          className="nav-btn"
          type="button"
          onClick={handleBreathClick}
        >
          ↻ 呼吸光流 BREATH
        </button>
        <span className="micro-caption hide-sm">
          LOCAL-FIRST · MULTI-MARKET · SCROLL TO ENTER
        </span>
      </footer>
    </div>
  );
}
