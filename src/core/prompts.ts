import { STYLE_PRESETS, type StyleId } from './types';

export interface PromptOptions {
  style: StyleId;
  /** Appended to every prompt, e.g. a recurring character description. */
  extra?: string;
  vertical?: boolean;
}

/** Builds the final English prompt for one scene. */
export function buildImagePrompt(scenePrompt: string, options: PromptOptions): string {
  const preset = STYLE_PRESETS[options.style];
  const framing =
    options.vertical === false
      ? 'wide editorial framing'
      : 'vertical 9:16 composition, subject centered, room for a caption at the bottom';
  return [scenePrompt.trim(), framing, preset.suffix, options.extra?.trim()].filter(Boolean).join(', ');
}

export function negativePrompt(style: StyleId): string {
  return STYLE_PRESETS[style].negative;
}
