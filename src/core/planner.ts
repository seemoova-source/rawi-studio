import { buildImagePrompt } from './prompts';
import { pollinationsChat } from '../providers/pollinations';
import type { StyleId } from './types';

export interface PlanScene {
  caption: string;
  prompt: string;
}

export interface Plan {
  title: string;
  caption: string;
  hashtags: string[];
  scenes: PlanScene[];
  source: 'model' | 'fallback';
}

export interface PlanOptions {
  idea: string;
  style: StyleId;
  sceneCount: number;
  brand: string;
}

const SYSTEM_PROMPT = `أنت مخرج ومونتير إعلانات لروائي عربي.
تاخد فكرة أو مقطع من رواية، وترجّع خطة فيديو قصير (ريلز عمودي 9:16) بالشكل ده بالظبط:
{"title": "عنوان قصير بالعربي", "caption": "كابشن نشر بالعربي فيه سطر تشويقي ونداء لطيف", "hashtags": ["#...","#..."], "scenes": [{"caption": "سطر عربي قصير جدًا يظهر على الشاشة (أقل من 40 حرف)", "prompt": "English visual description for an image model"}]}
قواعد:
- كل caption عربي فصيح بسيط، فيه إيقاع، ومش مكرر.
- كل prompt إنجليزي، يوصف مشهد بصري واحد واضح (مكان، شخص، إضاءة، مزاج) من غير أي نص أو حروف داخل الصورة.
- التتابع يحكي قصة: بداية، تصعيد، ذروة، خاتمة.
- من غير أي كلام عن الذكاء الاصطناعي أو الأدوات.
ارجّع JSON فقط.`;

function stripFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  return (fenced ? fenced[1] : trimmed).trim();
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

/** Deterministic fallback so the studio still works if the text model is down. */
export function fallbackPlan(options: PlanOptions): Plan {
  const clean = options.idea.replace(/\s+/g, ' ').trim();
  const sentences = clean
    .split(/[.،؛!؟\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3);
  const chunks: string[] = [];
  const per = Math.max(1, Math.ceil(sentences.length / options.sceneCount));
  for (let i = 0; i < sentences.length && chunks.length < options.sceneCount; i += per) {
    chunks.push(sentences.slice(i, i + per).join('، '));
  }
  while (chunks.length < options.sceneCount) chunks.push(clean || 'مشهد صامت');

  return {
    title: clean.split(/[.،\n]/)[0]?.slice(0, 48) || 'فكرة جديدة',
    caption: `${clean.slice(0, 120)}…`,
    hashtags: ['#روايات', '#حمدي_خالد', '#كتابة'],
    scenes: chunks.slice(0, options.sceneCount).map((chunk) => ({
      caption: chunk.slice(0, 38),
      prompt: `Cinematic illustration of this moment: ${chunk}. Dramatic light, atmospheric depth, no text.`,
    })),
    source: 'fallback',
  };
}

export async function buildPlan(options: PlanOptions): Promise<Plan> {
  const userPrompt = `عدد المشاهد المطلوب: ${options.sceneCount}.
اسم صاحب العمل (يظهر في النهاية، من غير ما تحطه في الكابشن): ${options.brand}.
الفكرة أو النص:
"""
${options.idea.slice(0, 6000)}
"""`;

  try {
    const raw = await pollinationsChat([
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ]);
    const parsed = JSON.parse(stripFences(raw)) as {
      title?: unknown;
      caption?: unknown;
      hashtags?: unknown;
      scenes?: { caption?: unknown; prompt?: unknown }[];
    };
    const scenes = (parsed.scenes ?? [])
      .map((scene) => ({ caption: asString(scene.caption), prompt: asString(scene.prompt) }))
      .filter((scene) => scene.prompt.length > 8)
      .slice(0, options.sceneCount);

    if (scenes.length === 0) throw new Error('empty plan');

    return {
      title: asString(parsed.title, options.idea.slice(0, 40)),
      caption: asString(parsed.caption, options.idea.slice(0, 120)),
      hashtags: Array.isArray(parsed.hashtags)
        ? parsed.hashtags.map((tag) => asString(tag)).filter(Boolean).slice(0, 8)
        : [],
      scenes: scenes.map((scene) => ({
        caption: scene.caption || scene.prompt.slice(0, 38),
        prompt: buildImagePrompt(scene.prompt, { style: options.style }),
      })),
      source: 'model',
    };
  } catch {
    const plan = fallbackPlan(options);
    return {
      ...plan,
      scenes: plan.scenes.map((scene) => ({
        ...scene,
        prompt: buildImagePrompt(scene.prompt, { style: options.style }),
      })),
    };
  }
}
