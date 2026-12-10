/** Pure timeline math for the video renderer — no canvas, no DOM, unit tested. */

export interface TimelineOptions {
  sceneSeconds: number;
  fps: number;
  introSeconds: number;
  outroSeconds: number;
  /** Crossfade length at the head of every scene. */
  transitionSeconds: number;
}

export interface Segment {
  index: number;
  start: number;
  duration: number;
}

export interface Timeline {
  intro: Segment;
  scenes: Segment[];
  outro: Segment;
  total: number;
  fps: number;
  totalFrames: number;
  transitionSeconds: number;
}

export const DEFAULT_TIMELINE: Omit<TimelineOptions, 'sceneSeconds'> = {
  fps: 30,
  introSeconds: 2.2,
  outroSeconds: 2.4,
  transitionSeconds: 0.45,
};

export function buildTimeline(sceneCount: number, options: TimelineOptions): Timeline {
  const count = Math.max(1, sceneCount);
  const scenes: Segment[] = [];
  let cursor = options.introSeconds;
  for (let index = 0; index < count; index += 1) {
    scenes.push({ index, start: cursor, duration: options.sceneSeconds });
    cursor += options.sceneSeconds;
  }
  const outro: Segment = { index: count, start: cursor, duration: options.outroSeconds };
  const total = cursor + options.outroSeconds;
  return {
    intro: { index: -1, start: 0, duration: options.introSeconds },
    scenes,
    outro,
    total,
    fps: options.fps,
    totalFrames: Math.round(total * options.fps),
    transitionSeconds: options.transitionSeconds,
  };
}

export type FramePhase = 'intro' | 'scene' | 'outro';

export interface FrameState {
  phase: FramePhase;
  /** Index of the scene being drawn; -1 for intro, scenes.length for outro. */
  sceneIndex: number;
  /** 0..1 inside the current segment. */
  progress: number;
  /** Previous scene still visible under a crossfade, when applicable. */
  previousSceneIndex: number | null;
  /** 0..1 crossfade weight of the current scene over the previous one. */
  transition: number;
}

export function locate(timeline: Timeline, time: number): FrameState {
  const t = Math.min(Math.max(time, 0), timeline.total - 1e-6);
  if (t < timeline.intro.duration) {
    return { phase: 'intro', sceneIndex: -1, progress: t / timeline.intro.duration, previousSceneIndex: null, transition: 1 };
  }
  for (const scene of timeline.scenes) {
    if (t >= scene.start && t < scene.start + scene.duration) {
      const local = t - scene.start;
      const progress = local / scene.duration;
      const previous = scene.index > 0 ? scene.index - 1 : null;
      if (previous !== null && local < timeline.transitionSeconds) {
        return {
          phase: 'scene',
          sceneIndex: scene.index,
          progress,
          previousSceneIndex: previous,
          transition: local / timeline.transitionSeconds,
        };
      }
      return { phase: 'scene', sceneIndex: scene.index, progress, previousSceneIndex: null, transition: 1 };
    }
  }
  const outroProgress = (t - timeline.outro.start) / timeline.outro.duration;
  return {
    phase: 'outro',
    sceneIndex: timeline.scenes.length,
    progress: Math.min(1, Math.max(0, outroProgress)),
    previousSceneIndex: null,
    transition: 1,
  };
}

/** Smooth ease-in-out used for every motion in the video. */
export function easeInOut(value: number): number {
  const t = Math.min(1, Math.max(0, value));
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function easeOut(value: number): number {
  const t = Math.min(1, Math.max(0, value));
  return 1 - Math.pow(1 - t, 3);
}
