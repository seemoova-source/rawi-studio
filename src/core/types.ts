/** Shared domain types for the studio. Everything the app persists is here. */

export type StyleId = 'cinematic' | 'anime' | 'realistic' | 'fantasy' | 'noir' | 'ink';

export type SceneStatus = 'idle' | 'queued' | 'generating' | 'ready' | 'error';

export interface Scene {
  id: string;
  index: number;
  /** Arabic caption burned into the video. */
  caption: string;
  /** English visual prompt sent to the image model. */
  prompt: string;
  imageAssetId?: string;
  candidates: string[];
  status: SceneStatus;
  error?: string;
}

export interface Project {
  id: string;
  title: string;
  idea: string;
  style: StyleId;
  scenes: Scene[];
  caption: string;
  hashtags: string[];
  createdAt: number;
  updatedAt: number;
  videoAssetId?: string;
}

export type AssetKind = 'image' | 'video' | 'poster';

export interface Asset {
  id: string;
  kind: AssetKind;
  name: string;
  mime: string;
  blob: Blob;
  width?: number;
  height?: number;
  durationMs?: number;
  createdAt: number;
  meta?: Record<string, string | number>;
}

export interface Settings {
  /** Which free image model route to use. */
  provider: 'pollinations' | 'cloudflare';
  /** Cloudflare Workers AI (free 10k neurons/day) needs an account id + token. */
  cfAccountId: string;
  cfToken: string;
  brand: string;
  watermark: boolean;
  sceneSeconds: number;
  /** Pollinations keyless allows 1 image / 45s per IP; we pace a little slower. */
  imageIntervalMs: number;
  candidatesPerScene: number;
}

export const DEFAULT_SETTINGS: Settings = {
  provider: 'pollinations',
  cfAccountId: '',
  cfToken: '',
  brand: 'حمدي خالد',
  watermark: true,
  sceneSeconds: 4,
  imageIntervalMs: 47000,
  candidatesPerScene: 1,
};

export const STYLE_PRESETS: Record<StyleId, { label: string; suffix: string; negative: string }> = {
  cinematic: {
    label: 'سينمائي',
    suffix:
      'cinematic still, anamorphic lens, volumetric light, deep shadows, rich gold and emerald palette, 35mm film grain, dramatic composition, ultra detailed',
    negative: 'text, watermark, logo, low quality, deformed hands, extra limbs, cartoon',
  },
  anime: {
    label: 'أنمي',
    suffix:
      'cinematic anime key visual, hand painted background, dramatic rim light, detailed eyes, atmospheric dust, muted jewel tones, high detail',
    negative: 'photo, 3d render, text, watermark, blurry',
  },
  realistic: {
    label: 'واقعي',
    suffix: 'photorealistic editorial photograph, natural light, shallow depth of field, 50mm, fine texture, high dynamic range',
    negative: 'illustration, painting, text, watermark, plastic skin',
  },
  fantasy: {
    label: 'فانتازيا',
    suffix: 'epic fantasy concept art, painterly, glowing runes, ancient stone, mist, emerald and gold light, intricate detail',
    negative: 'modern objects, text, watermark, low detail',
  },
  noir: {
    label: 'نوار',
    suffix: 'film noir still, hard key light, rain, smoke, high contrast monochrome with a single gold accent, moody',
    negative: 'flat lighting, bright colors, text, watermark',
  },
  ink: {
    label: 'حبر عربي',
    suffix: 'arabic ink wash illustration, manuscript texture, gold leaf accents, calligraphic swirls, aged paper, elegant',
    negative: 'photo, 3d, text, watermark, clutter',
  },
};
