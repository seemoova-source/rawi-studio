import { describe, expect, it } from 'vitest';
import { fallbackPlan } from '../src/core/planner';

describe('fallbackPlan', () => {
  it('splits the idea into the requested number of scenes', () => {
    const plan = fallbackPlan({
      idea: 'بحار يبحث عن مدينة. الرمال تكشف الطريق. المدينة بتتكلم. النهاية مفتوحة.',
      style: 'cinematic',
      sceneCount: 3,
      brand: 'حمدي خالد',
    });
    expect(plan.scenes).toHaveLength(3);
    expect(plan.source).toBe('fallback');
    expect(plan.scenes.every((scene) => scene.prompt.length > 10)).toBe(true);
  });

  it('pads when the idea is shorter than the scene count', () => {
    const plan = fallbackPlan({ idea: 'فكرة قصيرة', style: 'ink', sceneCount: 4, brand: 'حمدي خالد' });
    expect(plan.scenes).toHaveLength(4);
  });
});
