import { create } from 'zustand';
import type { DrawTool, NormalizedPoint, Stroke } from '@shared/types';

/** 12 curated high-contrast comic colors matching the Just Saying! palette */
export const CANVAS_PALETTE = [
  { name: 'Deep Ink', hex: '#1A1A2E' },
  { name: 'Ink Muted', hex: '#5A5A72' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Electric Violet', hex: '#7C5CFF' },
  { name: 'Chili Red', hex: '#FF4D4D' },
  { name: 'Flame Amber', hex: '#FFAE00' },
  { name: 'Toxic Lime', hex: '#B8FF00' },
  { name: 'Forest Green', hex: '#16A34A' },
  { name: 'Sky Blue', hex: '#0EA5E9' },
  { name: 'Hot Pink', hex: '#EC4899' },
  { name: 'Warm Brown', hex: '#92400E' },
  { name: 'Soft Peach', hex: '#FDBA74' },
] as const;

/** Brush diameter presets in reference 800px canvas space */
export const BRUSH_SIZES = [
  { id: 'sm', label: 'Small', value: 5, dotPx: 6 },
  { id: 'md', label: 'Medium', value: 11, dotPx: 11 },
  { id: 'lg', label: 'Large', value: 22, dotPx: 17 },
] as const;

interface CanvasState {
  strokes: Stroke[];
  activeStroke: Stroke | null;
  remotePreview: Stroke | null;
  tool: DrawTool;
  color: string;
  brushSize: number;

  setTool: (tool: DrawTool) => void;
  setColor: (color: string) => void;
  setBrushSize: (size: number) => void;

  startStroke: (point: NormalizedPoint) => void;
  appendPoint: (point: NormalizedPoint) => void;
  commitStroke: () => Stroke | null;

  undo: () => void;
  clear: () => void;

  // Remote multiplayer sync actions
  syncStrokes: (strokes: Stroke[]) => void;
  setRemotePreview: (stroke: Stroke | null) => void;
  commitRemoteStroke: (stroke: Stroke) => void;
  applyRemoteAction: (action: 'undo' | 'clear') => void;
}

function makeStrokeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const useCanvasStore = create<CanvasState>((set, get) => ({
  strokes: [],
  activeStroke: null,
  remotePreview: null,
  tool: 'pen',
  color: CANVAS_PALETTE[0].hex,
  brushSize: BRUSH_SIZES[1].value,

  setTool: (tool) => set({ tool }),
  setColor: (color) => set({ color, tool: 'pen' }),
  setBrushSize: (brushSize) => set({ brushSize }),

  startStroke: (point) => {
    const { tool, color, brushSize } = get();
    set({
      activeStroke: {
        id: makeStrokeId(),
        tool,
        color: tool === 'eraser' ? '#FFFFFF' : color,
        size: tool === 'eraser' ? brushSize * 1.8 : brushSize,
        points: [point],
      },
    });
  },

  appendPoint: (point) => {
    const { activeStroke } = get();
    if (!activeStroke) return;

    const prev = activeStroke.points[activeStroke.points.length - 1];
    if (prev && Math.hypot(point[0] - prev[0], point[1] - prev[1]) < 0.0012) {
      return;
    }

    set({
      activeStroke: {
        ...activeStroke,
        points: [...activeStroke.points, point],
      },
    });
  },

  commitStroke: () => {
    const { activeStroke, strokes } = get();
    if (!activeStroke) return null;
    set({
      strokes: [...strokes, activeStroke],
      activeStroke: null,
    });
    return activeStroke;
  },

  undo: () =>
    set((state) => {
      if (state.activeStroke) return { activeStroke: null };
      if (state.strokes.length === 0) return state;
      return { strokes: state.strokes.slice(0, -1) };
    }),

  clear: () => set({ strokes: [], activeStroke: null, remotePreview: null }),

  syncStrokes: (strokes) => set({ strokes, activeStroke: null, remotePreview: null }),
  setRemotePreview: (remotePreview) => set({ remotePreview }),
  commitRemoteStroke: (stroke) =>
    set((state) => ({
      strokes: [...state.strokes, stroke],
      remotePreview: null,
    })),
  applyRemoteAction: (action) =>
    set((state) => {
      if (action === 'clear') return { strokes: [], remotePreview: null };
      return { strokes: state.strokes.slice(0, -1), remotePreview: null };
    }),
}));
