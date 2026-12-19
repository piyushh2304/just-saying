import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { GalleryEntry } from '@shared/types';
import { drawStroke } from '../../utils/strokeRender';
import { Badge, Button, Modal } from '../ui';

interface ReplayModalProps {
  entry: GalleryEntry | null;
  onClose: () => void;
}

/**
 * Animated stroke-by-stroke Replay Player for Gallery of Shame entries.
 */
export function ReplayModal({ entry, onClose }: ReplayModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [replaySeed, setReplaySeed] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!entry) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = 640;
    const height = 400;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    if (entry.strokes.length === 0) {
      setProgress(100);
      return;
    }

    let strokeIdx = 0;
    let pointIdx = 1;
    let rafId = 0;

    const step = () => {
      if (strokeIdx >= entry.strokes.length) {
        setProgress(100);
        return;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < strokeIdx; i++) {
        drawStroke(ctx, entry.strokes[i], width, height);
      }

      const current = entry.strokes[strokeIdx];
      drawStroke(
        ctx,
        { ...current, points: current.points.slice(0, pointIdx) },
        width,
        height
      );

      pointIdx += 3;
      if (pointIdx > current.points.length) {
        strokeIdx += 1;
        pointIdx = 1;
      }

      setProgress(Math.round((strokeIdx / entry.strokes.length) * 100));
      rafId = requestAnimationFrame(step);
    };

    setProgress(0);
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [entry, replaySeed]);

  return (
    <Modal
      open={Boolean(entry)}
      title={entry ? `"${entry.prompt}"` : 'Replay'}
      description={entry ? `Drawn by ${entry.drawerName} • Roasting ${entry.targetName}` : undefined}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      {entry && (
        <div className="flex flex-col gap-gutter-md">
          <div className="ink-card rounded-xl bg-white overflow-hidden">
            <canvas ref={canvasRef} className="w-full h-auto block" />
          </div>

          <div className="flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm flex-1">
              <Badge tone="amber" mono>
                {progress}%
              </Badge>
              <div className="flex-1 h-2.5 rounded-full bg-cream-muted border-2 border-dark-ink overflow-hidden">
                <div
                  className="h-full bg-toxic-lime transition-all duration-100"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <Button variant="secondary" size="sm" onClick={() => setReplaySeed((s) => s + 1)}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Replay</span>
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
