import { Eraser, Pencil, Trash2, Undo2 } from 'lucide-react';
import { BRUSH_SIZES, CANVAS_PALETTE, useCanvasStore } from '../../store/useCanvasStore';
import { useGameStore } from '../../store/useGameStore';
import { socket } from '../../lib/socket';
import { useSoundFx } from '../../hooks/useSoundFx';
import { Button, Tooltip } from '../ui';
import { cn } from '../../lib/utils';

/**
 * Tactile neo-brutalist drawing tool dock matching the Stitch Active Game screen.
 * Reuses Step 1 Button & Tooltip primitives for consistent feel everywhere.
 */
export function Toolbar() {
  const tool = useCanvasStore((s) => s.tool);
  const color = useCanvasStore((s) => s.color);
  const brushSize = useCanvasStore((s) => s.brushSize);
  const strokeCount = useCanvasStore((s) => s.strokes.length);

  const setTool = useCanvasStore((s) => s.setTool);
  const setColor = useCanvasStore((s) => s.setColor);
  const setBrushSize = useCanvasStore((s) => s.setBrushSize);
  const undo = useCanvasStore((s) => s.undo);
  const clear = useCanvasStore((s) => s.clear);

  const { playPop, playWhoosh } = useSoundFx();

  return (
    <div
      className="ink-card bg-surface-card rounded-xl px-3 py-2.5 flex flex-wrap items-center justify-between gap-gutter-sm"
      role="toolbar"
      aria-label="Drawing tools"
    >
      {/* Pen & Eraser */}
      <div className="flex items-center gap-gutter-xs">
        <Tooltip content="Pen (P)">
          <Button
            variant={tool === 'pen' ? 'primary' : 'surface'}
            size="sm"
            className="w-10 h-10 p-0 rounded"
            onClick={() => {
              setTool('pen');
              playPop();
            }}
            aria-label="Pen tool"
            aria-pressed={tool === 'pen'}
          >
            <Pencil className="w-4 h-4" />
          </Button>
        </Tooltip>

        <Tooltip content="Eraser (E)">
          <Button
            variant={tool === 'eraser' ? 'primary' : 'surface'}
            size="sm"
            className="w-10 h-10 p-0 rounded"
            onClick={() => {
              setTool('eraser');
              playPop();
            }}
            aria-label="Eraser tool"
            aria-pressed={tool === 'eraser'}
          >
            <Eraser className="w-4 h-4" />
          </Button>
        </Tooltip>
      </div>

      <div className="hidden sm:block w-0.5 h-7 bg-cream-muted" aria-hidden="true" />

      {/* 12-Color Swatch Palette */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Brush colors">
        {CANVAS_PALETTE.map((swatch) => {
          const isSelected = tool === 'pen' && color === swatch.hex;
          return (
            <Tooltip key={swatch.hex} content={swatch.name}>
              <button
                type="button"
                onClick={() => {
                  setColor(swatch.hex);
                  playPop();
                }}
                aria-label={swatch.name}
                aria-pressed={isSelected}
                style={{ backgroundColor: swatch.hex }}
                className={cn(
                  'w-6 h-6 rounded-full border-2 border-dark-ink cursor-pointer transition-transform duration-press hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-violet',
                  isSelected && 'ring-2 ring-electric-violet ring-offset-2 scale-110'
                )}
              />
            </Tooltip>
          );
        })}
      </div>

      <div className="hidden sm:block w-0.5 h-7 bg-cream-muted" aria-hidden="true" />

      {/* Brush Size Dots */}
      <div className="flex items-center gap-1.5" role="group" aria-label="Brush size">
        {BRUSH_SIZES.map((preset) => {
          const isSelected = brushSize === preset.value;
          return (
            <Tooltip key={preset.id} content={`${preset.label} brush`}>
              <button
                type="button"
                onClick={() => {
                  setBrushSize(preset.value);
                  playPop();
                }}
                aria-label={`${preset.label} brush`}
                aria-pressed={isSelected}
                className={cn(
                  'w-8 h-8 rounded-full border-2 border-dark-ink flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-violet',
                  isSelected ? 'bg-toxic-lime' : 'bg-warm-cream hover:bg-cream-muted'
                )}
              >
                <span
                  className="rounded-full bg-dark-ink"
                  style={{ width: preset.dotPx, height: preset.dotPx }}
                />
              </button>
            </Tooltip>
          );
        })}
      </div>

      <div className="hidden sm:block w-0.5 h-7 bg-cream-muted" aria-hidden="true" />

      {/* Undo & Clear */}
      <div className="flex items-center gap-gutter-xs">
        <Tooltip content="Undo (Ctrl+Z)">
          <Button
            variant="surface"
            size="sm"
            className="w-10 h-10 p-0 rounded"
            disabled={strokeCount === 0}
            onClick={() => {
              undo();
              playPop();
              const { isMultiplayer, view } = useGameStore.getState();
              if (isMultiplayer && view === 'game' && socket.connected) {
                socket.emit('canvas:action', 'undo');
              }
            }}
            aria-label="Undo last stroke"
          >
            <Undo2 className="w-4 h-4" />
          </Button>
        </Tooltip>

        <Tooltip content="Clear canvas">
          <Button
            variant="destructive"
            size="sm"
            className="w-10 h-10 p-0 rounded"
            disabled={strokeCount === 0}
            onClick={() => {
              clear();
              playWhoosh();
              const { isMultiplayer, view } = useGameStore.getState();
              if (isMultiplayer && view === 'game' && socket.connected) {
                socket.emit('canvas:action', 'clear');
              }
            }}
            aria-label="Clear canvas"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </Tooltip>
      </div>
    </div>
  );
}
