import { flushSync } from 'react-dom';

export type ThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'theme';
const THEME_CHANGE_EVENT = 'portfolio-theme-change';
const TRANSITION_DURATION_MS = 1050;
const KEYFRAME_COUNT = 42;
const VERTEX_COUNT = 64;

interface WaveLayerConfig {
  leadPx: number;
  ampScale: number;
  phaseOffset: number;
  speedMultiplier: number;
}

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition?: () => void;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => ViewTransitionLike;
};

let isTransitioning = false;

export function getStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') {
    return saved;
  }
  return document.documentElement.classList.contains('light') ? 'light' : 'dark';
}

export function applyThemeToDom(theme: ThemeMode): void {
  const root = document.documentElement;
  if (theme === 'light') {
    root.classList.add('light');
    root.classList.remove('dark');
  } else {
    root.classList.remove('light');
    root.classList.add('dark');
  }
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_CHANGE_EVENT, { detail: theme }));
}

export function subscribeThemeChange(listener: (theme: ThemeMode) => void): () => void {
  const handler = (event: Event) => {
    const customEvent = event as CustomEvent<ThemeMode>;
    if (customEvent.detail === 'light' || customEvent.detail === 'dark') {
      listener(customEvent.detail);
    }
  };
  window.addEventListener(THEME_CHANGE_EVENT, handler);
  return () => window.removeEventListener(THEME_CHANGE_EVENT, handler);
}

/**
 * Silky fluid easing: zero harsh start/stop, smooth liquid acceleration and glide.
 */
function easeFluid(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  // Smooth S-curve with gentle early bloom (C2-continuous feel)
  const smootherstep = t * t * t * (t * (t * 6 - 15) + 10);
  const softOut = 1 - Math.pow(1 - t, 2.4);
  return smootherstep * 0.78 + softOut * 0.22;
}

/**
 * Computes a lush, low-frequency multi-harmonic liquid radius at angle `theta` and progress `p`.
 * Lower harmonics (3, 5, 8) produce broad, silky rolling waves rather than jagged ripples.
 */
function computeWaveRadius(
  theta: number,
  p: number,
  maxDist: number,
  viewportScale: number,
  layer: WaveLayerConfig
): number {
  const eased = easeFluid(p);
  const baseRadius = maxDist * eased;

  // Smooth bell envelope: starts at 0 at the button center, swells gracefully mid-screen
  const waveEnvelope = Math.sin(Math.PI * Math.pow(p, 0.85));

  // Gentle downward gravity pour so liquid flows organically from the clicked button
  const gravitySurge = 1 + 0.12 * Math.sin(theta) * Math.sin(Math.PI * p);

  const time = p * Math.PI * 2.6 * layer.speedMultiplier;
  const phase = layer.phaseOffset;

  // Three broad, silky traveling liquid harmonics
  const w1 = Math.sin(theta * 3 + time * 1.0 + phase) * 32;
  const w2 = Math.sin(theta * 5 - time * 1.45 + phase * 1.5) * 18;
  const w3 = Math.cos(theta * 8 + time * 1.9 - phase * 0.8) * 8;

  const waveOffset = (w1 + w2 + w3) * layer.ampScale * viewportScale * waveEnvelope;
  const leadOffset = layer.leadPx * viewportScale * waveEnvelope;

  return Math.max(0, baseRadius * gravitySurge + leadOffset + waveOffset);
}

/**
 * Builds CSS `polygon(...)` keyframes for the main liquid theme body.
 */
function buildLiquidPolygonKeyframes(
  ox: number,
  oy: number,
  width: number,
  height: number,
  layer: WaveLayerConfig
): string[] {
  const maxDistX = Math.max(ox, width - ox);
  const maxDistY = Math.max(oy, height - oy);
  const viewportScale = Math.max(0.65, Math.min(1.25, Math.hypot(width, height) / 1400));
  const maxDist = Math.hypot(maxDistX, maxDistY) + 160 * viewportScale;

  const frames: string[] = new Array(KEYFRAME_COUNT + 1);

  for (let frameIdx = 0; frameIdx <= KEYFRAME_COUNT; frameIdx++) {
    const p = frameIdx / KEYFRAME_COUNT;
    const points: string[] = new Array(VERTEX_COUNT);

    for (let i = 0; i < VERTEX_COUNT; i++) {
      const theta = (i / VERTEX_COUNT) * Math.PI * 2;
      const r = computeWaveRadius(theta, p, maxDist, viewportScale, layer);
      const x = ox + Math.cos(theta) * r;
      const y = oy + Math.sin(theta) * r;
      points[i] = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    }

    frames[frameIdx] = `polygon(${points.join(', ')})`;
  }

  return frames;
}

/**
 * Builds a single hollow wavy liquid crest band (clockwise outer + counter-clockwise inner)
 * that glides smoothly across the advancing boundary between old and new themes.
 */
function buildLiquidRingKeyframes(
  ox: number,
  oy: number,
  width: number,
  height: number,
  outerLayer: WaveLayerConfig,
  innerLayer: WaveLayerConfig
): string[] {
  const maxDistX = Math.max(ox, width - ox);
  const maxDistY = Math.max(oy, height - oy);
  const viewportScale = Math.max(0.65, Math.min(1.25, Math.hypot(width, height) / 1400));
  const maxDist = Math.hypot(maxDistX, maxDistY) + 160 * viewportScale;

  const frames: string[] = new Array(KEYFRAME_COUNT + 1);

  for (let frameIdx = 0; frameIdx <= KEYFRAME_COUNT; frameIdx++) {
    const p = frameIdx / KEYFRAME_COUNT;
    const outerPoints: string[] = new Array(VERTEX_COUNT + 1);
    const innerPoints: string[] = new Array(VERTEX_COUNT + 1);

    for (let i = 0; i <= VERTEX_COUNT; i++) {
      const idx = i % VERTEX_COUNT;
      const theta = (idx / VERTEX_COUNT) * Math.PI * 2;
      const rIn = computeWaveRadius(theta, p, maxDist, viewportScale, innerLayer);
      const rOutRaw = computeWaveRadius(theta, p, maxDist, viewportScale, outerLayer);
      const rOut = Math.max(rIn + 2, rOutRaw);

      outerPoints[i] = `${(ox + Math.cos(theta) * rOut).toFixed(1)}px ${(oy + Math.sin(theta) * rOut).toFixed(1)}px`;
      innerPoints[VERTEX_COUNT - i] = `${(ox + Math.cos(theta) * rIn).toFixed(1)}px ${(oy + Math.sin(theta) * rIn).toFixed(1)}px`;
    }

    frames[frameIdx] = `polygon(nonzero, ${outerPoints.join(', ')}, ${innerPoints.join(', ')})`;
  }

  return frames;
}

function getOriginPoint(
  event?: React.MouseEvent<HTMLElement> | MouseEvent | null,
  fallbackEl?: HTMLElement | null
): { ox: number; oy: number } {
  const target = (event?.currentTarget as HTMLElement | null) ?? fallbackEl;
  if (target && typeof target.getBoundingClientRect === 'function') {
    const rect = target.getBoundingClientRect();
    return {
      ox: rect.left + rect.width / 2,
      oy: rect.top + rect.height / 2,
    };
  }
  if (event && typeof event.clientX === 'number' && typeof event.clientY === 'number') {
    return { ox: event.clientX, oy: event.clientY };
  }
  return {
    ox: window.innerWidth / 2,
    oy: 32,
  };
}

function createLiquidLayerElement(
  transitionName: string,
  background: string
): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'liquid-theme-wave-layer';
  el.style.viewTransitionName = transitionName;
  el.style.background = background;
  return el;
}

/**
 * Smooth Canvas fallback for browsers without `document.startViewTransition`.
 */
function runCanvasLiquidFallback(
  nextTheme: ThemeMode,
  ox: number,
  oy: number,
  onThemeCommit: () => void
): void {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.style.zIndex = '99999';
  canvas.style.pointerEvents = 'none';
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    onThemeCommit();
    canvas.remove();
    isTransitioning = false;
    return;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const viewportScale = Math.max(0.65, Math.min(1.25, Math.hypot(width, height) / 1400));
  const maxDist =
    Math.hypot(Math.max(ox, width - ox), Math.max(oy, height - oy)) + 160 * viewportScale;

  const isLight = nextTheme === 'light';
  const layers: Array<{ config: WaveLayerConfig; fill: string }> = [
    {
      config: { leadPx: 54, ampScale: 1.18, phaseOffset: 1.0, speedMultiplier: 1.12 },
      fill: isLight ? 'rgba(225, 224, 204, 0.52)' : 'rgba(56, 189, 248, 0.22)',
    },
    {
      config: { leadPx: 0, ampScale: 0.96, phaseOffset: 0, speedMultiplier: 1.0 },
      fill: isLight ? '#F9F9FB' : '#000000',
    },
  ];

  const startTime = performance.now();
  let committed = false;

  const drawFrame = (now: number) => {
    const elapsed = now - startTime;
    const p = Math.min(1, elapsed / TRANSITION_DURATION_MS);

    ctx.clearRect(0, 0, width, height);

    for (const { config, fill } of layers) {
      ctx.beginPath();
      for (let i = 0; i <= VERTEX_COUNT; i++) {
        const theta = (i / VERTEX_COUNT) * Math.PI * 2;
        const r = computeWaveRadius(theta, p, maxDist, viewportScale, config);
        const x = ox + Math.cos(theta) * r;
        const y = oy + Math.sin(theta) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }

    if (p < 1) {
      requestAnimationFrame(drawFrame);
    } else if (!committed) {
      committed = true;
      onThemeCommit();
      canvas.style.transition = 'opacity 260ms ease-out';
      canvas.style.opacity = '0';
      window.setTimeout(() => {
        canvas.remove();
        isTransitioning = false;
      }, 280);
    }
  };

  requestAnimationFrame(drawFrame);
}

/**
 * Triggers a silky, GPU-friendly full-page liquid wave theme transition
 * erupting from the exact clicked toggle button.
 */
export function triggerLiquidThemeTransition(
  nextTheme: ThemeMode,
  options: {
    event?: React.MouseEvent<HTMLElement> | MouseEvent | null;
    originElement?: HTMLElement | null;
    onCommitState?: (theme: ThemeMode) => void;
  } = {}
): void {
  if (typeof window === 'undefined') return;

  const commit = () => {
    applyThemeToDom(nextTheme);
    if (options.onCommitState) {
      flushSync(() => {
        options.onCommitState?.(nextTheme);
      });
    }
  };

  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    commit();
    return;
  }

  if (isTransitioning) return;
  isTransitioning = true;

  const { ox, oy } = getOriginPoint(options.event, options.originElement);
  const doc = document as DocumentWithViewTransition;

  if (typeof doc.startViewTransition !== 'function') {
    runCanvasLiquidFallback(nextTheme, ox, oy, commit);
    return;
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const isLight = nextTheme === 'light';

  const mainLayer: WaveLayerConfig = {
    leadPx: 0,
    ampScale: 0.96,
    phaseOffset: 0,
    speedMultiplier: 1.0,
  };

  // Single sculpted translucent liquid wave crest straddling the advancing theme frontier
  const crestKeyframes = buildLiquidRingKeyframes(
    ox,
    oy,
    width,
    height,
    { leadPx: 54, ampScale: 1.2, phaseOffset: 1.05, speedMultiplier: 1.15 },
    { leadPx: -26, ampScale: 0.88, phaseOffset: -0.45, speedMultiplier: 0.94 }
  );

  const mainKeyframes = buildLiquidPolygonKeyframes(ox, oy, width, height, mainLayer);

  const crestBg = isLight
    ? `radial-gradient(circle at ${ox}px ${oy}px, rgba(255, 255, 255, 0.58) 0%, rgba(235, 234, 222, 0.52) 48%, rgba(186, 230, 253, 0.38) 78%, rgba(249, 249, 251, 0.55) 100%)`
    : `radial-gradient(circle at ${ox}px ${oy}px, rgba(56, 189, 248, 0.22) 0%, rgba(222, 219, 200, 0.2) 45%, rgba(18, 22, 32, 0.58) 76%, rgba(56, 189, 248, 0.24) 100%)`;

  const crestLayer = createLiquidLayerElement('liquid-wave-outer', crestBg);

  const root = document.documentElement;
  root.classList.add('theme-transitioning');

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    crestLayer.remove();
    root.classList.remove('theme-transitioning');
    isTransitioning = false;
  };

  try {
    const transition = doc.startViewTransition(() => {
      document.body.appendChild(crestLayer);
      commit();
    });

    transition.ready
      .then(() => {
        const animTiming: KeyframeAnimationOptions = {
          duration: TRANSITION_DURATION_MS,
          easing: 'linear',
          fill: 'forwards',
        };

        root.animate(
          { clipPath: crestKeyframes },
          { ...animTiming, pseudoElement: '::view-transition-new(liquid-wave-outer)' }
        );

        root.animate(
          { clipPath: mainKeyframes },
          { ...animTiming, pseudoElement: '::view-transition-new(root)' }
        );
      })
      .catch(() => {
        cleanup();
      });

    transition.finished.finally(cleanup);
  } catch {
    cleanup();
    commit();
  }
}
