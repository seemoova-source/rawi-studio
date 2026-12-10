import { describe, expect, it } from 'vitest';
import { buildTimeline, easeInOut, locate } from '../src/render/timeline';

const options = { sceneSeconds: 4, fps: 30, introSeconds: 2.2, outroSeconds: 2.4, transitionSeconds: 0.45 };

describe('buildTimeline', () => {
  it('lays intro, scenes and outro back to back', () => {
    const timeline = buildTimeline(3, options);
    expect(timeline.intro.start).toBe(0);
    expect(timeline.scenes[0].start).toBeCloseTo(2.2);
    expect(timeline.scenes[2].start).toBeCloseTo(2.2 + 8);
    expect(timeline.outro.start).toBeCloseTo(2.2 + 12);
    expect(timeline.total).toBeCloseTo(2.2 + 12 + 2.4);
    expect(timeline.totalFrames).toBe(Math.round(timeline.total * 30));
  });

  it('never returns zero scenes', () => {
    const timeline = buildTimeline(0, options);
    expect(timeline.scenes).toHaveLength(1);
  });
});

describe('locate', () => {
  const timeline = buildTimeline(2, options);

  it('reports the intro first', () => {
    const state = locate(timeline, 1);
    expect(state.phase).toBe('intro');
    expect(state.progress).toBeGreaterThan(0.4);
  });

  it('reports a crossfade at the head of the second scene', () => {
    const state = locate(timeline, timeline.scenes[1].start + 0.2);
    expect(state.phase).toBe('scene');
    expect(state.sceneIndex).toBe(1);
    expect(state.previousSceneIndex).toBe(0);
    expect(state.transition).toBeCloseTo(0.2 / 0.45, 5);
  });

  it('drops the previous scene once the transition ends', () => {
    const state = locate(timeline, timeline.scenes[1].start + 1);
    expect(state.previousSceneIndex).toBeNull();
    expect(state.transition).toBe(1);
  });

  it('lands on the outro at the end', () => {
    const state = locate(timeline, timeline.total + 5);
    expect(state.phase).toBe('outro');
    expect(state.progress).toBeLessThanOrEqual(1);
  });
});

describe('easeInOut', () => {
  it('is symmetric and clamped', () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(-3)).toBe(0);
    expect(easeInOut(9)).toBe(1);
  });
});
