import { describe, expect, it } from 'vitest';
import { buildImagePrompt, negativePrompt } from '../src/core/prompts';
import { STYLE_PRESETS } from '../src/core/types';

describe('buildImagePrompt', () => {
  it('keeps the scene prompt, adds framing and style', () => {
    const prompt = buildImagePrompt('a sailor on a wooden ship', { style: 'cinematic' });
    expect(prompt).toContain('a sailor on a wooden ship');
    expect(prompt).toContain('9:16');
    expect(prompt).toContain(STYLE_PRESETS.cinematic.suffix);
  });

  it('appends extra direction when given', () => {
    const prompt = buildImagePrompt('a gate', { style: 'anime', extra: 'same hero, green cloak' });
    expect(prompt.endsWith('same hero, green cloak')).toBe(true);
  });

  it('exposes a negative prompt per style', () => {
    expect(negativePrompt('noir')).toContain('text');
  });
});
