import { getStroke } from 'perfect-freehand';
import type { Stroke } from '@shared/types';

const REFERENCE_WIDTH = 800;

/**
 * Turns a polygon point list from perfect-freehand into a smooth SVG path string
 * using quadratic midpoint curves.
 */
function getSvgPathFromStroke(points: number[][]): string {
  if (points.length === 0) return '';

  const d = points.reduce<(string | number)[]>(
    (acc, [x0, y0], i, arr) => {
      const [x1, y1] = arr[(i + 1) % arr.length];
      acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
      return acc;
    },
    ['M', ...points[0], 'Q']
  );

  d.push('Z');
  return d.join(' ');
}

/**
 * Renders a single normalized vector stroke onto a 2D canvas context.
 */
export function drawStroke(
  ctx: CanvasRenderingContext2D,
  stroke: Stroke,
  width: number,
  height: number
) {
  if (stroke.points.length === 0) return;

  const scale = width / REFERENCE_WIDTH;
  const scaledSize = Math.max(2, stroke.size * scale);

  // Single tap/dot renders cleanly as a crisp circle
  if (stroke.points.length === 1) {
    const [nx, ny] = stroke.points[0];
    ctx.fillStyle = stroke.tool === 'eraser' ? '#FFFFFF' : stroke.color;
    ctx.beginPath();
    ctx.arc(nx * width, ny * height, scaledSize / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const pixelPoints = stroke.points.map(([nx, ny, p]) => [nx * width, ny * height, p]);
  const outline = getStroke(pixelPoints, {
    size: scaledSize,
    thinning: stroke.tool === 'eraser' ? 0 : 0.45,
    smoothing: 0.55,
    streamline: 0.5,
    simulatePressure: stroke.tool !== 'eraser',
  });

  const pathData = getSvgPathFromStroke(outline);
  if (!pathData) return;

  ctx.fillStyle = stroke.tool === 'eraser' ? '#FFFFFF' : stroke.color;
  ctx.fill(new Path2D(pathData));
}

/**
 * Clears and redraws all committed strokes plus the optional live in-progress stroke.
 */
export function renderCanvas(
  ctx: CanvasRenderingContext2D,
  strokes: Stroke[],
  activeStroke: Stroke | null,
  width: number,
  height: number
) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  for (const stroke of strokes) {
    drawStroke(ctx, stroke, width, height);
  }

  if (activeStroke) {
    drawStroke(ctx, activeStroke, width, height);
  }
}
