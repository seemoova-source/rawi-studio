import { COLORS, drawCover, drawGrain, drawVignette, font } from './draw';

export type PosterTemplate = 'cover' | 'poster' | 'story';

export interface PosterOptions {
  template: PosterTemplate;
  title: string;
  subtitle: string;
  author: string;
  image: ImageBitmap | null;
}

const SIZES: Record<PosterTemplate, { width: number; height: number }> = {
  cover: { width: 1080, height: 1600 },
  poster: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
};

const TOP_LABEL = 'ديوان الروائي';
const FALLBACK_AUTHOR = 'حمدي خالد';

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

interface Ink {
  ascent: number;
  descent: number;
}

/** Real ink box of one rendered line, so gaps are measured instead of guessed. */
function inkOf(ctx: CanvasRenderingContext2D, text: string, fontStr: string): Ink {
  ctx.font = fontStr;
  const metrics = ctx.measureText(text || 'م');
  return {
    ascent: metrics.actualBoundingBoxAscent || 0,
    descent: metrics.actualBoundingBoxDescent || 0,
  };
}

interface Layout {
  width: number;
  height: number;
  inset: number;
  inset2: number;
  labelBaseline: number;
  titleFont: string;
  titleLines: string[];
  titleLineHeight: number;
  titleFirstBaseline: number;
  titleBlockTop: number;
  ruleY: number;
  ruleWidth: number;
  subtitleFont: string;
  subtitleLines: string[];
  subtitleLineHeight: number;
  subtitleFirstBaseline: number;
  authorFont: string;
  authorBaseline: number;
  ornamentY: number;
  ornamentWidth: number;
}

function layoutPoster(ctx: CanvasRenderingContext2D, options: PosterOptions): Layout {
  const { width, height } = SIZES[options.template];
  const inset = Math.round(width * 0.055);
  const inset2 = inset + 12;
  const maxTextWidth = width - inset * 4;

  const labelFont = font(30, 600, 'Cairo');
  const labelInk = inkOf(ctx, TOP_LABEL, labelFont);
  const labelBaseline = inset2 + 46 + labelInk.ascent;

  // Bottom block: author name sits a measured distance above the inner frame,
  // with a small ornament above it so nothing touches the letter descenders.
  const authorFont = font(options.template === 'poster' ? 40 : 46, 600, 'Cairo');
  const authorText = options.author.trim() || FALLBACK_AUTHOR;
  const authorInk = inkOf(ctx, authorText, authorFont);
  const innerBottom = height - inset2;
  const authorBaseline = Math.round(innerBottom - width * 0.062 - authorInk.descent);
  const authorTop = authorBaseline - authorInk.ascent;
  const ornamentY = Math.round(authorTop - width * 0.032);
  const ornamentWidth = Math.round(width * 0.085);

  const subtitleFont = font(34, 400, 'Cairo');
  const subtitleLines = options.subtitle.trim() ? wrap(ctx, options.subtitle.trim(), maxTextWidth).slice(0, 3) : [];
  const subtitleLineHeight = 52;
  const subtitleInk = subtitleLines.length
    ? subtitleLines.map((line) => inkOf(ctx, line, subtitleFont))
    : [];

  // Vertical band the text group may use: below the top label, above the author ornament.
  const bandTop = labelBaseline + Math.round(height * 0.045);
  const bandBottom = ornamentY - Math.round(height * 0.045);

  const ruleThickness = 2;
  const gapTitleRule = Math.round(width * 0.045);
  const gapRuleSubtitle = Math.round(width * 0.038);
  const gapSubtitleAuthor = Math.round(width * 0.05);

  const baseTitleSize = options.template === 'poster' ? 98 : 112;
  let titleSize = baseTitleSize;
  let titleLines: string[] = [];
  let titleLineHeight = 0;
  let groupHeight = 0;

  // Shrink the title until it fits in the band (max 3 lines).
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const titleFont = font(titleSize, 700);
    ctx.font = titleFont;
    titleLines = wrap(ctx, options.title.trim() || 'بلا عنوان', maxTextWidth);
    titleLineHeight = Math.round(titleSize * 1.16);
    const titleInk = titleLines.map((line) => inkOf(ctx, line, titleFont));
    const titleHeight =
      (titleLines.length - 1) * titleLineHeight + titleInk[0].ascent + titleInk[titleInk.length - 1].descent;
    const subtitleHeight = subtitleLines.length
      ? (subtitleLines.length - 1) * subtitleLineHeight +
        subtitleInk[0].ascent +
        subtitleInk[subtitleInk.length - 1].descent
      : 0;
    groupHeight =
      titleHeight +
      (subtitleLines.length ? gapTitleRule + ruleThickness + gapRuleSubtitle + subtitleHeight : 0);

    const fitsBand = groupHeight <= bandBottom - bandTop;
    const fitsLines = titleLines.length <= 3;
    if (fitsBand && fitsLines) break;
    titleSize = Math.round(titleSize * 0.92);
    if (titleSize < 56) {
      titleSize = 56;
      break;
    }
  }

  const titleFont = font(titleSize, 700);
  const titleInk = titleLines.map((line) => inkOf(ctx, line, titleFont));
  const titleHeight =
    (titleLines.length - 1) * titleLineHeight + titleInk[0].ascent + titleInk[titleInk.length - 1].descent;
  const subtitleHeight = subtitleLines.length
    ? (subtitleLines.length - 1) * subtitleLineHeight +
      subtitleInk[0].ascent +
      subtitleInk[subtitleInk.length - 1].descent
    : 0;
  groupHeight =
    titleHeight + (subtitleLines.length ? gapTitleRule + ruleThickness + gapRuleSubtitle + subtitleHeight : 0);

  // Centre the title group in the free band so the cover reads balanced at any title length.
  const groupTop = Math.round(bandTop + Math.max(0, (bandBottom - bandTop - groupHeight) * 0.56));
  const titleFirstBaseline = groupTop + titleInk[0].ascent;
  const ruleY = titleFirstBaseline + (titleLines.length - 1) * titleLineHeight + titleInk[titleInk.length - 1].descent + gapTitleRule;
  const subtitleFirstBaseline = subtitleLines.length
    ? ruleY + ruleThickness + gapRuleSubtitle + subtitleInk[0].ascent
    : 0;

  // Guard: the subtitle must never run into the author block.
  const subtitleBottom = subtitleLines.length
    ? subtitleFirstBaseline + (subtitleLines.length - 1) * subtitleLineHeight + subtitleInk[subtitleInk.length - 1].descent
    : ruleY;
  const overflow = subtitleBottom + gapSubtitleAuthor - ornamentY;
  const shift = overflow > 0 ? Math.ceil(overflow) : 0;

  return {
    width,
    height,
    inset,
    inset2,
    labelBaseline: labelBaseline - shift,
    titleFont,
    titleLines,
    titleLineHeight,
    titleFirstBaseline: titleFirstBaseline - shift,
    titleBlockTop: groupTop - shift,
    ruleY: ruleY - shift,
    ruleWidth: Math.round(width * 0.2),
    subtitleFont,
    subtitleLines,
    subtitleLineHeight,
    subtitleFirstBaseline: subtitleFirstBaseline - shift,
    authorFont,
    authorBaseline,
    ornamentY,
    ornamentWidth,
  };
}

function drawDiamond(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size, y);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - size, y);
  ctx.closePath();
  ctx.fill();
}

/** Thin gold rule with a diamond at each end, used between title and subtitle. */
function drawOrnamentRule(ctx: CanvasRenderingContext2D, centerX: number, y: number, width: number): void {
  const half = width / 2;
  ctx.strokeStyle = 'rgba(217,180,91,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(centerX - half + 10, y);
  ctx.lineTo(centerX + half - 10, y);
  ctx.stroke();
  ctx.fillStyle = 'rgba(243,220,154,0.9)';
  drawDiamond(ctx, centerX - half + 6, y, 5);
  drawDiamond(ctx, centerX + half - 6, y, 5);
}

/** Renders a book cover / promo poster / story card to a PNG blob. */
export async function renderPoster(options: PosterOptions): Promise<{ blob: Blob; width: number; height: number }> {
  const canvas = document.createElement('canvas');
  const { width, height } = SIZES[options.template];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');

  await document.fonts.ready;

  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(0, 0, width, height);

  // Text is laid out first so the scrim can be placed behind it.
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  const layout = layoutPoster(ctx, options);
  ctx.restore();

  if (options.image) {
    ctx.filter = 'saturate(0.95) contrast(1.06) brightness(0.92)';
    drawCover(ctx, options.image, width, height, 1.02, 0, 0);
    ctx.filter = 'none';
    const shade = ctx.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, 'rgba(4,8,7,0.4)');
    shade.addColorStop(0.42, 'rgba(4,8,7,0.22)');
    shade.addColorStop(1, 'rgba(4,8,7,0.95)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);

    // Soft scrim behind the text block so a bright photo never eats the type.
    const scrimTop = Math.max(0, layout.titleBlockTop - height * 0.09);
    const scrimBottom = Math.min(height, layout.authorBaseline + height * 0.055);
    const scrim = ctx.createLinearGradient(0, scrimTop, 0, scrimBottom);
    scrim.addColorStop(0, 'rgba(4,8,7,0)');
    scrim.addColorStop(0.28, 'rgba(4,8,7,0.5)');
    scrim.addColorStop(0.72, 'rgba(4,8,7,0.5)');
    scrim.addColorStop(1, 'rgba(4,8,7,0)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, scrimTop, width, scrimBottom - scrimTop);
  } else {
    const gradient = ctx.createRadialGradient(width / 2, height * 0.35, 30, width / 2, height * 0.5, height * 0.85);
    gradient.addColorStop(0, '#123a30');
    gradient.addColorStop(0.6, COLORS.inkSoft);
    gradient.addColorStop(1, '#040706');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  drawVignette(ctx, width, height);

  ctx.strokeStyle = 'rgba(217,180,91,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(layout.inset, layout.inset, width - layout.inset * 2, height - layout.inset * 2);
  ctx.strokeStyle = 'rgba(217,180,91,0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(layout.inset2, layout.inset2, width - layout.inset2 * 2, height - layout.inset2 * 2);

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';

  // Top label
  ctx.fillStyle = COLORS.goldBright;
  ctx.font = font(30, 600, 'Cairo');
  ctx.letterSpacing = '2px';
  ctx.fillText(TOP_LABEL, width / 2, layout.labelBaseline);
  ctx.letterSpacing = '0px';

  // Title
  ctx.fillStyle = COLORS.parchment;
  ctx.font = layout.titleFont;
  layout.titleLines.forEach((line, index) => {
    ctx.fillText(line, width / 2, layout.titleFirstBaseline + index * layout.titleLineHeight);
  });

  // Title rule + subtitle
  if (layout.subtitleLines.length) {
    drawOrnamentRule(ctx, width / 2, layout.ruleY, layout.ruleWidth);
    ctx.fillStyle = COLORS.muted;
    ctx.font = layout.subtitleFont;
    layout.subtitleLines.forEach((line, index) => {
      ctx.fillText(line, width / 2, layout.subtitleFirstBaseline + index * layout.subtitleLineHeight);
    });
  }

  // Author ornament + name
  drawOrnamentRule(ctx, width / 2, layout.ornamentY, layout.ornamentWidth);
  ctx.fillStyle = COLORS.goldBright;
  ctx.font = layout.authorFont;
  ctx.letterSpacing = '1px';
  ctx.fillText(options.author.trim() || FALLBACK_AUTHOR, width / 2, layout.authorBaseline);
  ctx.letterSpacing = '0px';

  ctx.restore();

  drawGrain(ctx, width, height, 7);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('تعذّر تصدير الصورة');
  return { blob, width, height };
}
