/** Canvas drawing primitives shared by the video renderer and the poster maker. */

export const COLORS = {
  ink: '#060a09',
  inkSoft: '#0b1210',
  emerald: '#0f5d4a',
  emeraldBright: '#1fa37c',
  gold: '#d9b45b',
  goldBright: '#f3dc9a',
  parchment: '#f4ecd9',
  muted: '#a9a294',
};

export const HEADING_FONT = 'Amiri';
export const BODY_FONT = 'Cairo';

export function font(size: number, weight = 700, family = HEADING_FONT): string {
  return `${weight} ${size}px "${family}", "Amiri", "Cairo", serif`;
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export interface WrappedLine {
  words: { text: string; x: number; width: number }[];
  width: number;
  y: number;
}

/** Wraps Arabic (or any) text to a pixel width, keeping per-word positions for kinetic reveals. */
export function wrapWords(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  lineHeight: number,
  startY: number,
): WrappedLine[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: WrappedLine[] = [];
  let current: WrappedLine = { words: [], width: 0, y: startY };
  const space = ctx.measureText(' ').width;

  for (const word of words) {
    const width = ctx.measureText(word).width;
    const extra = current.words.length > 0 ? space + width : width;
    if (current.width + extra > maxWidth && current.words.length > 0) {
      lines.push(current);
      current = { words: [{ text: word, x: 0, width }], width, y: current.y + lineHeight };
    } else {
      current.words.push({ text: word, x: 0, width });
      current.width += extra;
    }
  }
  if (current.words.length > 0) lines.push(current);

  // Position words right-to-left inside each line (RTL reading order).
  for (const line of lines) {
    let cursor = 0;
    for (let i = line.words.length - 1; i >= 0; i -= 1) {
      const word = line.words[i];
      word.x = cursor;
      cursor += word.width + space;
    }
  }
  return lines;
}

export interface KineticOptions {
  centerX: number;
  maxWidth: number;
  lineHeight: number;
  fill: string;
  reveal: number; // 0..1
  glow?: string;
}

/** Draws wrapped text word by word, each word fading and rising into place. */
export function drawKineticText(ctx: CanvasRenderingContext2D, text: string, topY: number, options: KineticOptions): void {
  const lines = wrapWords(ctx, text, options.maxWidth, options.lineHeight, topY);
  const totalWords = lines.reduce((sum, line) => sum + line.words.length, 0);
  const revealed = Math.max(0, Math.min(1, options.reveal)) * totalWords;
  let seen = 0;

  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.direction = 'rtl';
  for (const line of lines) {
    for (let i = line.words.length - 1; i >= 0; i -= 1) {
      const word = line.words[i];
      const order = seen + (line.words.length - 1 - i);
      const local = Math.max(0, Math.min(1, revealed - order));
      if (local > 0) {
        const alpha = local;
        const rise = (1 - local) * 26;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = options.fill;
        if (options.glow) {
          ctx.shadowColor = options.glow;
          ctx.shadowBlur = 24;
        }
        ctx.fillText(word.text, options.centerX + line.width / 2 - word.x, line.y + rise);
        ctx.shadowBlur = 0;
      }
    }
    seen += line.words.length;
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** Vertical gradient scrim so captions stay readable over any image. */
export function drawScrim(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const gradient = ctx.createLinearGradient(0, height * 0.42, 0, height);
  gradient.addColorStop(0, 'rgba(4,8,7,0)');
  gradient.addColorStop(0.55, 'rgba(4,8,7,0.62)');
  gradient.addColorStop(1, 'rgba(3,6,6,0.96)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, height * 0.42, width, height * 0.58);
}

export function drawVignette(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const gradient = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.25, width / 2, height / 2, Math.max(width, height) * 0.75);
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

let grainTile: HTMLCanvasElement | null = null;

function getGrainTile(): HTMLCanvasElement {
  if (grainTile) return grainTile;
  const size = 220;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const image = ctx.createImageData(size, size);
    for (let i = 0; i < image.data.length; i += 4) {
      const value = 120 + Math.random() * 135;
      image.data[i] = value;
      image.data[i + 1] = value;
      image.data[i + 2] = value;
      image.data[i + 3] = 22;
    }
    ctx.putImageData(image, 0, 0);
  }
  grainTile = canvas;
  return canvas;
}

/** Light film grain hides upscaling softness and adds a printed feel. */
export function drawGrain(ctx: CanvasRenderingContext2D, width: number, height: number, frame: number): void {
  const tile = getGrainTile();
  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) return;
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.translate((frame * 37) % tile.width, (frame * 53) % tile.height);
  ctx.fillStyle = pattern;
  ctx.fillRect(-tile.width, -tile.height, width + tile.width * 2, height + tile.height * 2);
  ctx.restore();
}

/** Draws an image covering the frame with a slow zoom/pan (Ken Burns). */
export function drawCover(
  ctx: CanvasRenderingContext2D,
  image: ImageBitmap | HTMLImageElement,
  width: number,
  height: number,
  zoom: number,
  panX: number,
  panY: number,
): void {
  const imageWidth = 'width' in image ? image.width : 1;
  const imageHeight = 'height' in image ? image.height : 1;
  const baseScale = Math.max(width / imageWidth, height / imageHeight);
  const scale = baseScale * zoom;
  const drawWidth = imageWidth * scale;
  const drawHeight = imageHeight * scale;
  const x = (width - drawWidth) / 2 + panX * (drawWidth - width) * 0.5;
  const y = (height - drawHeight) / 2 + panY * (drawHeight - height) * 0.5;
  ctx.drawImage(image, x, y, drawWidth, drawHeight);
}

/** Gold ring ornament used on the title and end cards. */
export function drawOrnament(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, progress: number): void {
  const p = Math.min(1, Math.max(0, progress));
  ctx.save();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.9 * p;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * (0.85 + 0.15 * p), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
  ctx.stroke();

  ctx.globalAlpha = 0.55 * p;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = p;
  ctx.fillStyle = COLORS.goldBright;
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.32);
  ctx.lineTo(cx + radius * 0.22, cy);
  ctx.lineTo(cx, cy + radius * 0.32);
  ctx.lineTo(cx - radius * 0.22, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
