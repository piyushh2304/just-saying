import { useEffect, useRef, type PointerEvent } from 'react';
import { useCanvasStore } from '../../store/useCanvasStore';
import { useGameStore } from '../../store/useGameStore';
import { socket } from '../../lib/socket';
import { renderCanvas } from '../../utils/strokeRender';
import { cn } from '../../lib/utils';
import type { NormalizedPoint } from '@shared/types';

interface DrawingBoardProps {
  /** Disable pointer input for guessers / viewers. */
  readOnly?: boolean;
  className?: string;
}

/**
 * HiDPI HTML5 Canvas drawing board powered by perfect-freehand and Pointer Events.
 * Streams throttled previews + committed strokes over Socket.IO in multiplayer mode.
 */
export function DrawingBoard({ readOnly = false, className }: DrawingBoardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sizeRef = useRef({ width: 0, height: 0 });
  const isDrawingRef = useRef(false);
  const lastPreviewSentRef = useRef(0);

  const strokes = useCanvasStore((s) => s.strokes);
  const activeStroke = useCanvasStore((s) => s.activeStroke);
  const remotePreview = useCanvasStore((s) => s.remotePreview);
  const tool = useCanvasStore((s) => s.tool);
  const startStroke = useCanvasStore((s) => s.startStroke);
  const appendPoint = useCanvasStore((s) => s.appendPoint);
  const commitStroke = useCanvasStore((s) => s.commitStroke);

  // Sync canvas backing resolution to display size * devicePixelRatio
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));

      sizeRef.current = { width, height };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const state = useCanvasStore.getState();
      renderCanvas(ctx, state.strokes, state.activeStroke ?? state.remotePreview, width, height);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    return () => observer.disconnect();
  }, []);

  // Re-render whenever strokes, live activeStroke, or remotePreview change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const frame = requestAnimationFrame(() => {
      renderCanvas(
        ctx,
        strokes,
        activeStroke ?? remotePreview,
        sizeRef.current.width,
        sizeRef.current.height
      );
    });

    return () => cancelAnimationFrame(frame);
  }, [strokes, activeStroke, remotePreview]);

  const toNormalizedPoint = (e: PointerEvent<HTMLCanvasElement>): NormalizedPoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));
    const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;
    return [x, y, pressure];
  };

  const emitPreviewIfMultiplayer = () => {
    const { isMultiplayer, view } = useGameStore.getState();
    if (!isMultiplayer || view !== 'game' || !socket.connected) return;
    const now = performance.now();
    if (now - lastPreviewSentRef.current < 32) return; // ~30fps throttle
    const current = useCanvasStore.getState().activeStroke;
    if (current) {
      lastPreviewSentRef.current = now;
      socket.emit('canvas:stroke_preview', current);
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (readOnly || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    startStroke(toNormalizedPoint(e));
    emitPreviewIfMultiplayer();
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (readOnly || !isDrawingRef.current) return;
    appendPoint(toNormalizedPoint(e));
    emitPreviewIfMultiplayer();
  };

  const handlePointerEnd = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    isDrawingRef.current = false;
    const committed = commitStroke();

    const { isMultiplayer, view } = useGameStore.getState();
    if (committed && isMultiplayer && view === 'game' && socket.connected) {
      socket.emit('canvas:stroke_commit', committed);
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        'ink-card relative w-full h-full min-h-[340px] rounded-xl bg-white overflow-hidden select-none',
        className
      )}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className={cn(
          'absolute inset-0 block touch-none',
          readOnly ? 'cursor-default' : tool === 'eraser' ? 'cursor-cell' : 'cursor-crosshair'
        )}
        aria-label="Drawing canvas"
      />

      {strokes.length === 0 && !activeStroke && !remotePreview && !readOnly && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="font-label text-label-lg text-dark-ink/25 select-none">
            Start sketching your roast here...
          </span>
        </div>
      )}
    </div>
  );
}
