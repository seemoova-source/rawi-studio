import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { buildTimeline, easeInOut, easeOut, locate, type Timeline } from './timeline';
import {
  COLORS,
  drawCover,
  drawGrain,
  drawKineticText,
  drawOrnament,
  drawScrim,
  drawVignette,
  font,
} from './draw';

export interface SceneVisual {
  caption: string;
  image: ImageBitmap | null;
}

export interface VideoOptions {
  width: number;
  height: number;
  fps: number;
  sceneSeconds: number;
  brand: string;
  title: string;
  watermark: boolean;
}

export interface VideoResult {
  blob: Blob;
  mime: string;
  durationMs: number;
  width: number;
  height: number;
  encoder: 'webcodecs' | 'mediarecorder';
}

export type ProgressFn = (percent: number, note: string) => void;

const DEFAULT_OPTIONS: VideoOptions = {
  width: 1080,
  height: 1920,
  fps: 30,
  sceneSeconds: 4,
  brand: 'حمدي خالد',
  title: '',
  watermark: true,
};

function drawBackdrop(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const gradient = ctx.createRadialGradient(width / 2, height * 0.42, 40, width / 2, height * 0.5, height * 0.8);
  gradient.addColorStop(0, '#0d2a24');
  gradient.addColorStop(0.55, COLORS.inkSoft);
  gradient.addColorStop(1, '#040706');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

function drawIntro(ctx: CanvasRenderingContext2D, options: VideoOptions, progress: number): void {
  const { width, height } = options;
  drawBackdrop(ctx, width, height);
  const p = easeOut(progress);
  drawOrnament(ctx, width / 2, height * 0.4, 150, p);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.globalAlpha = Math.min(1, p * 1.4);
  ctx.fillStyle = COLORS.goldBright;
  ctx.font = font(34, 600, 'Cairo');
  ctx.fillText('استوديو الروائي', width / 2, height * 0.4 - 210);

  ctx.fillStyle = COLORS.parchment;
  ctx.font = font(96, 700);
  const title = options.title.trim() || 'حكاية جديدة';
  const words = title.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > width * 0.78 && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  const startY = height * 0.4 + 190;
  lines.slice(0, 3).forEach((text, index) => {
    ctx.fillText(text, width / 2, startY + index * 118);
  });

  ctx.globalAlpha = p * 0.85;
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  const rule = width * 0.22 * p;
  ctx.beginPath();
  ctx.moveTo(width / 2 - rule, startY + lines.length * 118 + 30);
  ctx.lineTo(width / 2 + rule, startY + lines.length * 118 + 30);
  ctx.stroke();
  ctx.restore();
}

function drawSceneFrame(
  ctx: CanvasRenderingContext2D,
  options: VideoOptions,
  scene: SceneVisual,
  index: number,
  progress: number,
  previous: SceneVisual | null,
  transition: number,
): void {
  const { width, height } = options;
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(0, 0, width, height);

  const direction = index % 2 === 0 ? 1 : -1;
  const zoom = 1.04 + 0.11 * easeInOut(progress);
  const panX = direction * (easeInOut(progress) - 0.5) * 0.5;
  const panY = (index % 3 === 0 ? -1 : 1) * (easeInOut(progress) - 0.5) * 0.25;

  if (previous?.image && transition < 1) {
    ctx.globalAlpha = 1;
    ctx.filter = 'saturate(1.02) contrast(1.03)';
    drawCover(ctx, previous.image, width, height, 1.04 + 0.11 * 0.5, 0, 0);
    ctx.filter = 'none';
    ctx.globalAlpha = transition;
  }

  if (scene.image) {
    ctx.filter = 'saturate(1.05) contrast(1.05)';
    drawCover(ctx, scene.image, width, height, zoom, panX, panY);
    ctx.filter = 'none';
  } else {
    drawBackdrop(ctx, width, height);
  }
  ctx.globalAlpha = 1;

  drawVignette(ctx, width, height);
  drawScrim(ctx, width, height);

  // Caption: words rise into place early in the scene.
  const reveal = Math.max(0, Math.min(1, (progress - 0.12) / 0.35));
  ctx.save();
  ctx.font = font(76, 700, 'Cairo');
  drawKineticText(ctx, scene.caption, height * 0.7, {
    centerX: width / 2,
    maxWidth: width * 0.84,
    lineHeight: 104,
    fill: COLORS.parchment,
    reveal,
    glow: 'rgba(0,0,0,0.65)',
  });
  ctx.restore();

  // Gold index and hairline.
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = COLORS.gold;
  ctx.font = font(30, 600, 'Cairo');
  ctx.textAlign = 'left';
  ctx.direction = 'ltr';
  ctx.fillText(String(index + 1).padStart(2, '0'), 56, 96);
  ctx.fillRect(56, 116, 46, 2);
  ctx.restore();

  if (options.watermark) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = COLORS.goldBright;
    ctx.font = font(26, 600, 'Cairo');
    ctx.textAlign = 'right';
    ctx.direction = 'rtl';
    ctx.fillText(options.brand, width - 56, 96);
    ctx.restore();
  }
}

function drawOutro(ctx: CanvasRenderingContext2D, options: VideoOptions, progress: number): void {
  const { width, height } = options;
  drawBackdrop(ctx, width, height);
  const p = easeOut(progress);
  drawOrnament(ctx, width / 2, height * 0.42, 130, p);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.globalAlpha = p;
  ctx.fillStyle = COLORS.parchment;
  ctx.font = font(68, 700, 'Cairo');
  ctx.fillText('من إنشاء', width / 2, height * 0.42 + 230);
  ctx.fillStyle = COLORS.goldBright;
  ctx.font = font(96, 700);
  ctx.fillText(options.brand, width / 2, height * 0.42 + 340);
  ctx.globalAlpha = p * 0.7;
  ctx.fillStyle = COLORS.muted;
  ctx.font = font(28, 400, 'Cairo');
  ctx.fillText('روايات · قصص · محتوى', width / 2, height * 0.42 + 420);
  ctx.restore();
}

/** Draws one frame of the finished video. Exported so the poster maker can reuse it. */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  timeline: Timeline,
  scenes: SceneVisual[],
  options: VideoOptions,
  time: number,
  frameIndex: number,
): void {
  const state = locate(timeline, time);
  const { width, height } = options;
  ctx.clearRect(0, 0, width, height);

  if (state.phase === 'intro') {
    drawIntro(ctx, options, state.progress);
  } else if (state.phase === 'scene') {
    const scene = scenes[state.sceneIndex] ?? { caption: '', image: null };
    const previous = state.previousSceneIndex !== null ? scenes[state.previousSceneIndex] ?? null : null;
    drawSceneFrame(ctx, options, scene, state.sceneIndex, state.progress, previous, state.transition);
  } else {
    drawOutro(ctx, options, state.progress);
  }
  drawGrain(ctx, width, height, frameIndex);
}

async function pickAvcConfig(width: number, height: number, fps: number, bitrate: number): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === 'undefined') return null;
  const codecs = ['avc1.640028', 'avc1.4D0028', 'avc1.42E028', 'avc1.640033'];
  for (const codec of codecs) {
    try {
      const support = await VideoEncoder.isConfigSupported({ codec, width, height, bitrate, framerate: fps });
      if (support.supported) {
        return { codec, width, height, bitrate, framerate: fps, latencyMode: 'quality' };
      }
    } catch {
      /* try the next codec */
    }
  }
  return null;
}

async function renderWithWebCodecs(
  canvas: HTMLCanvasElement,
  timeline: Timeline,
  scenes: SceneVisual[],
  options: VideoOptions,
  onProgress: ProgressFn,
): Promise<VideoResult | null> {
  const bitrate = 8_000_000;
  const config = await pickAvcConfig(options.width, options.height, options.fps, bitrate);
  if (!config) return null;

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width: options.width, height: options.height, frameRate: options.fps },
    fastStart: 'in-memory',
  });

  let encoderError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (error) => {
      encoderError = error;
    },
  });
  encoder.configure(config);

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('canvas 2d context unavailable');

  const frameDuration = 1_000_000 / options.fps;
  for (let frame = 0; frame < timeline.totalFrames; frame += 1) {
    if (encoderError) throw encoderError;
    drawFrame(ctx, timeline, scenes, options, frame / options.fps, frame);
    const videoFrame = new VideoFrame(canvas, { timestamp: Math.round(frame * frameDuration), duration: Math.round(frameDuration) });
    encoder.encode(videoFrame, { keyFrame: frame % (options.fps * 2) === 0 });
    videoFrame.close();
    if (encoder.encodeQueueSize > 6) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
    if (frame % 15 === 0) onProgress((frame / timeline.totalFrames) * 100, 'جاري ترميز الفيديو');
  }

  await encoder.flush();
  encoder.close();
  muxer.finalize();
  const buffer = muxer.target.buffer;
  onProgress(100, 'تم');
  return {
    blob: new Blob([buffer], { type: 'video/mp4' }),
    mime: 'video/mp4',
    durationMs: Math.round(timeline.total * 1000),
    width: options.width,
    height: options.height,
    encoder: 'webcodecs',
  };
}

async function renderWithMediaRecorder(
  canvas: HTMLCanvasElement,
  timeline: Timeline,
  scenes: SceneVisual[],
  options: VideoOptions,
  onProgress: ProgressFn,
): Promise<VideoResult> {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('canvas 2d context unavailable');
  const stream = canvas.captureStream(options.fps);
  const mimeCandidates = ['video/mp4;codecs=avc1.42E01E', 'video/webm;codecs=vp9', 'video/webm'];
  const mime = mimeCandidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  const finished = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  recorder.start(250);
  const startedAt = performance.now();
  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsed = (performance.now() - startedAt) / 1000;
      const frame = Math.min(timeline.totalFrames - 1, Math.round(elapsed * options.fps));
      drawFrame(ctx, timeline, scenes, options, frame / options.fps, frame);
      onProgress(Math.min(99, (elapsed / timeline.total) * 100), 'جاري التسجيل');
      if (elapsed >= timeline.total) resolve();
      else requestAnimationFrame(step);
    };
    step();
  });
  recorder.stop();
  await finished;
  stream.getTracks().forEach((track) => track.stop());
  onProgress(100, 'تم');
  return {
    blob: new Blob(chunks, { type: mime }),
    mime,
    durationMs: Math.round(timeline.total * 1000),
    width: options.width,
    height: options.height,
    encoder: 'mediarecorder',
  };
}

export async function renderVideo(
  scenes: SceneVisual[],
  partial: Partial<VideoOptions>,
  onProgress: ProgressFn = () => {},
): Promise<VideoResult> {
  const options: VideoOptions = { ...DEFAULT_OPTIONS, ...partial };
  const timeline = buildTimeline(scenes.length, {
    sceneSeconds: options.sceneSeconds,
    fps: options.fps,
    introSeconds: 2.2,
    outroSeconds: 2.4,
    transitionSeconds: 0.45,
  });

  const canvas = document.createElement('canvas');
  canvas.width = options.width;
  canvas.height = options.height;

  await document.fonts.ready;
  await Promise.all([
    document.fonts.load(`700 96px "${'Amiri'}"`),
    document.fonts.load(`700 76px "Cairo"`),
    document.fonts.load(`600 34px "Cairo"`),
  ]);

  const viaWebCodecs = await renderWithWebCodecs(canvas, timeline, scenes, options, onProgress);
  if (viaWebCodecs) return viaWebCodecs;
  onProgress(0, 'المتصفح مش بيدعم الترميز السريع، بنسجّل بالطريقة الاحتياطية');
  return renderWithMediaRecorder(canvas, timeline, scenes, options, onProgress);
}

export { DEFAULT_OPTIONS };
