# ARCHITECTURE

## Shape

Client-only React 19 + TypeScript app built with Vite. No backend, no database server: the
browser is the runtime, IndexedDB is the database, and every model call goes straight from the
browser to the free provider (both endpoints send CORS headers).

```
UI (features/*)  ->  core/*  ->  providers/*  ->  free model APIs
      |                 |
      |                 +->  db.ts (IndexedDB: projects, assets, settings)
      +->  render/*  ->  canvas -> WebCodecs (H.264) -> mp4-muxer -> Blob
```

## Layers

| Layer | Files | Responsibility |
| --- | --- | --- |
| Domain | core/types.ts, core/ids.ts | Project / Scene / Asset / Settings models, style presets |
| Persistence | core/db.ts | Typed IndexedDB wrapper, one store per entity, blobs kept as Blobs |
| Planning | core/planner.ts, core/prompts.ts | Idea to scene plan via the free text model, with a deterministic fallback; prompt composition per style |
| Scheduling | core/queue.ts | Serial queue with minimum spacing, retry-after honouring, abort support |
| Providers | providers/pollinations.ts, providers/cloudflare.ts | Two interchangeable image providers behind one ImageProvider interface |
| Rendering | render/timeline.ts, render/draw.ts, render/video.ts, render/poster.ts | Pure timeline math, canvas primitives, MP4 encoding, poster export |
| Quality | render/quality.ts | Laplacian-variance sharpness score used to pick the best of two candidates |
| UI | ui/kit.tsx, ui/AssetImage.tsx, features/* | Design-system primitives and the seven screens |

## Data flow of one video

1. buildPlan() asks the text model for strict JSON (title, caption, hashtags, scenes), strips code
   fences, validates, and falls back to fallbackPlan() on any failure.
2. StudioPage persists a Project to IndexedDB immediately, so a refresh never loses work.
3. runQueue() generates one image per scene, spacing requests by settings.imageIntervalMs
   (default 47 s, just above the provider's 45 s per-IP limit). A ProviderError carrying
   retryAfterMs is retried after the provider's own delay.
4. Each image is stored as an Asset (Blob) and the scene records imageAssetId.
5. renderVideo() builds a Timeline (intro 2.2 s + N x scene + outro 2.4 s), draws each frame with
   drawFrame(), encodes it with VideoEncoder (H.264, 8 Mbps, 30 fps) and muxes to MP4.
   MediaRecorder is the fallback when WebCodecs is unavailable.
6. The MP4 becomes an Asset and is downloadable from the studio and the library.

## Decisions worth knowing

- Single-file build. vite-plugin-singlefile inlines JS, CSS and the Arabic fonts into one
  dist/index.html, so the app can be hosted on GitHub Pages with no build step on the server.
  The published copy lives at the repo root as index.html; `npm run build` writes dist/, and the
  root file is that same build copied over. GitHub Pages serves the root of main.
- Cover layout is measured, not guessed. renderPoster.ts measures the real ink box of every line
  (actualBoundingBoxAscent/Descent) and stacks the author block, ornament, subtitle and title from
  those numbers, so no rule can cross an Arabic descender and long titles shrink to fit.
- Fonts bundled, not fetched. Amiri (headings) and Cairo (UI) come from @fontsource, so the look
  survives a blocked Google Fonts or an offline device. Canvas rendering waits for
  document.fonts.ready before drawing Arabic text.
- Pacing is a setting, not a constant. The 45 s limit is a provider rule; the queue treats it as
  configuration so a keyed route can run faster without code changes.
- Candidate picking is local. Choosing the best image needs no second model: a sharpness score on
  a 128x128 copy is cheap, deterministic and testable.
- No credentials, ever. The app never asks for a social login; publishing is a manual
  copy-and-upload step until a platform integration is agreed.

## Testing

npm test runs vitest over the pure layers: timeline layout and crossfades, queue ordering, retry
and abort, prompt composition, and the planner fallback (15 tests). The rendered output was
verified end to end in a headless Chrome run: 3 scenes, 3 images, 498 frames, a 16.6 s
1080x1920 H.264 MP4.
