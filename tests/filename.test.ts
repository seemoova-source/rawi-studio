import { describe, expect, it } from 'vitest';
import { safeFilename } from '../src/ui/kit';

describe('safeFilename', () => {
  it('keeps an Arabic title and adds the extension', () => {
    expect(safeFilename('مكتبة الرمال', 'rawi-cover', 'png')).toBe('مكتبة الرمال.png');
  });

  it('does not double an extension that is already there', () => {
    expect(safeFilename('rawi-video.mp4', 'rawi-video', 'mp4')).toBe('rawi-video.mp4');
  });

  it('strips path separators, reserved characters and bidi marks', () => {
    expect(safeFilename('a/b:c*?"<>|d\u200f', 'x', 'png')).toBe('a b c d.png');
  });

  it('falls back to a usable name when nothing is left', () => {
    expect(safeFilename('   ', 'rawi-cover', 'png')).toBe('rawi-cover.png');
  });

  it('keeps the extension when the title already carries another one', () => {
    expect(safeFilename('غلاف.png', 'rawi-cover', 'png')).toBe('غلاف.png');
  });
});
