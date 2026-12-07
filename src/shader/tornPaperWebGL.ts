import {
  HERO_TEAR_CONFIG,
  MAX_CURSOR_TEARS,
  NIGHT_TEAR_CONFIG,
  TearFieldState,
  clientToAspectCoords,
  computeNightSweep,
  computeOpeningFactor,
} from '../lib/tearEngine';

export interface TornPaperRendererOptions {
  canvas: HTMLCanvasElement;
  mode: 'hero' | 'night';
  topTextureUrl: string;
  underTextureUrl: string;
  handTextureUrl?: string;
  onReady?: () => void;
  onFallback?: () => void;
  onFirstTear?: () => void;
}

const VERTEX_SHADER_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uSkyTex;
uniform sampler2D uUnderTex;
uniform sampler2D uHandTex;

uniform vec2 uResolution;
uniform float uTime;
uniform float uOpen;
uniform float uSweep;
uniform float uMode; // 0.0 = hero, 1.0 = night
uniform float uHasHand;
uniform float uReducedMotion;
uniform vec2 uPointerNorm; // [-1, 1] smooth pointer for parallax
uniform vec3 uLiveCursor;  // xy = aspect pos, z = radius
uniform vec3 uTears[${MAX_CURSOR_TEARS}]; // xy = aspect pos, z = radius
uniform float uTopAspect;
uniform float uUnderAspect;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm3(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p = m * p * 2.04 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

float smax(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return max(a, b) + h * h * k * 0.25;
}

vec2 coverUv(vec2 uv, float canvasAspect, float texAspect, float zoom) {
  vec2 c = uv - 0.5;
  if (canvasAspect > texAspect) {
    c.y *= texAspect / canvasAspect;
  } else {
    c.x *= canvasAspect / texAspect;
  }
  return c / zoom + 0.5;
}

float sampleHandAlpha(vec2 huv) {
  if (huv.x <= 0.0 || huv.x >= 1.0 || huv.y <= 0.0 || huv.y >= 1.0) return 0.0;
  float a = texture2D(uHandTex, huv).a;
  // Fade top-right wrist corner over the inner half of the image so it melts into the painting
  float diag = ((huv.x - 0.5) + (huv.y - 0.5)); // 0 at center, 1.0 at top-right (1,1)
  float wristFade = 1.0 - smoothstep(0.32, 0.88, diag);
  // Soften right/top border near wrist so cut edge never appears
  float edgeTop = 1.0 - smoothstep(0.82, 0.99, huv.y) * smoothstep(0.42, 0.85, huv.x);
  float edgeRight = 1.0 - smoothstep(0.82, 0.99, huv.x) * smoothstep(0.42, 0.85, huv.y);
  return a * wristFade * edgeTop * edgeRight;
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = vec2((vUv.x - 0.5) * aspect, vUv.y - 0.5);
  float px = 1.4 / max(uResolution.y, 1.0);

  // 1. Compute base hole or night split field
  float field = -1.0;
  vec2 holeCenter = vec2(0.0, 0.0);

  if (uMode < 0.5) {
    // Hero mode: wider jagged aperture centred to frame both glowing crimson eyes clearly
    if (uOpen > 0.001) {
      vec2 hd = p - holeCenter;
      hd.x /= 1.24;
      float lowFbm = (fbm3(p * 3.4 + vec2(2.3, 5.1)) - 0.5) * 0.16; // +-0.08
      float baseRadius = 0.255 * uOpen;
      float baseHole = baseRadius - length(hd) + lowFbm * smoothstep(0.0, 0.25, uOpen);
      field = baseHole;
    }
  } else {
    // Night band mode: ragged slightly slanted vertical split revealing the crimson Tsukuyomi moon on the right
    float settledX = 0.03 * aspect;
    float startX = 0.5 * aspect + 0.34;
    float splitX = mix(startX, settledX, uSweep) + p.y * 0.13;
    float splitNoise = (fbm3(vec2(p.y * 2.5 + 1.2, 4.7)) - 0.5) * 0.34; // +-0.17
    field = (p.x - splitX) + splitNoise;
  }

  // 2. Smooth union with up to 18 cursor tears + live cursor circle
  for (int i = 0; i < ${MAX_CURSOR_TEARS}; i++) {
    vec3 tear = uTears[i];
    if (tear.z > 0.0005) {
      float tf = tear.z - length(p - tear.xy);
      field = smax(field, tf, 0.045);
    }
  }

  if (uLiveCursor.z > 0.0005) {
    float lf = uLiveCursor.z - length(p - uLiveCursor.xy);
    field = smax(field, lf, 0.045);
  }

  // 3. Three octaves of ragged paper edge noise
  float edgeNoise =
    (vnoise(p * 13.0 + vec2(3.1, 7.4)) - 0.5) * 2.0 * 0.05 +
    (vnoise(p * 42.0 + vec2(11.3, 2.9)) - 0.5) * 2.0 * 0.022 +
    (vnoise(p * 120.0 + vec2(5.7, 19.1)) - 0.5) * 2.0 * 0.006;

  // Apply edge noise only near active tears/holes so sealed paper stays intact
  float activeMask = smoothstep(-0.35, -0.06, field);
  field += edgeNoise * activeMask;

  // 4. Sample Twilight Clouds ("paper") texture with 6% zoom, slow 2-min drift, 0.6% noise flow, 0.6% pointer shift
  float motionScale = 1.0 - uReducedMotion;
  float driftX = sin(uTime * 0.05235988) * 0.012 * motionScale; // 2*PI / 120s
  vec2 flow = vec2(
    vnoise(p * 2.8 + vec2(uTime * 0.035 * motionScale, 1.4)) - 0.5,
    vnoise(p * 2.8 + vec2(8.2, -uTime * 0.028 * motionScale)) - 0.5
  ) * 0.006 * motionScale;
  vec2 skyShift = vec2(driftX, 0.0) + flow + uPointerNorm * 0.006 * motionScale;
  vec2 skyUv = clamp(coverUv(vUv, aspect, uTopAspect, 1.06) + skyShift, 0.001, 0.999);
  vec3 skyCol = texture2D(uSkyTex, skyUv).rgb;

  // 5. Sample Under texture (Itachi Crimson Eye or Tsukuyomi Moon): cover-fit, 10% zoom, opposite 1.6% parallax
  vec2 heroVerticalOffset = uMode < 0.5 ? vec2(0.0, 0.075) : vec2(0.0, 0.0);
  vec2 underShift = -uPointerNorm * 0.016 * motionScale + heroVerticalOffset;
  vec2 underUv = clamp(coverUv(vUv, aspect, uUnderAspect, 1.12) + underShift, 0.001, 0.999);
  vec3 underCol = texture2D(uUnderTex, underUv).rgb;

  // Inside hole: darken to 48% at rim, reaching full brightness 0.07 units in, plus subtle crimson Tsukuyomi edge warmth
  float rimShadow = mix(0.48, 1.0, smoothstep(0.0, 0.07, max(field, 0.0)));
  float crimsonRim = exp(-max(field, 0.0) / 0.028) * 0.24;
  vec3 insideCol = underCol * rimShadow + vec3(0.86, 0.11, 0.14) * crimsonRim;

  // 6. Paper edge: warm Japanese washi torn-paper core (width 0.007..0.022) + subtle crimson scorch + lifted lip shadow
  float distOut = max(-field, 0.0);
  float coreWidth = mix(0.007, 0.022, vnoise(p * 26.0 + vec2(4.2, 8.7)) * 0.65 + vnoise(p * 64.0 + vec2(1.9, 6.3)) * 0.35);

  float fibreFine = (vnoise(p * 210.0) - 0.5) * 0.055 + (vnoise(p * 420.0 + vec2(9.1, 2.3)) - 0.5) * 0.035;
  vec3 paperCore = vec3(0.965, 0.948, 0.922) + fibreFine;
  // Subtle crimson ember tint right along the innermost torn paper lip
  float innerLip = 1.0 - smoothstep(0.0, coreWidth * 0.45, distOut);
  paperCore = mix(paperCore, vec3(0.76, 0.14, 0.16), innerLip * 0.42);
  paperCore *= mix(0.84, 1.0, smoothstep(0.0, coreWidth * 0.38, distOut));

  // Lifted lip darkening outside the core
  float lipDist = max(distOut - coreWidth, 0.0);
  float lipBand = (1.0 - smoothstep(0.0, 0.05, lipDist)) * smoothstep(-px, px, distOut - coreWidth);
  float lipHighlight = exp(-pow((lipDist - 0.0025) / 0.0038, 2.0)) * 0.085;
  vec3 paperSurface = skyCol * (1.0 - lipBand * 0.16) + vec3(lipHighlight);

  // Blend core vs printed paper
  float coreMask = 1.0 - smoothstep(coreWidth - px * 1.4, coreWidth + px * 1.4, distOut);
  vec3 outsideCol = mix(paperSurface, paperCore, coreMask);

  // Composite inside hole vs paper outside
  float holeMask = smoothstep(-px, px, field);
  vec3 col = mix(outsideCol, insideCol, holeMask);

  // 7. Painted Hand (Hero mode only): square 0.5 wide centred (+0.045, -0.165) from hole centre
  if (uMode < 0.5 && uHasHand > 0.5 && uOpen > 0.46) {
    float handProg = smoothstep(0.48, 0.94, uOpen);
    float dropEase = 1.0 - pow(1.0 - handProg, 3.0);
    float dropY = (1.0 - dropEase) * 0.05;
    vec2 handCenter = holeCenter + vec2(0.045, -0.165 + dropY);
    vec2 huv = (p - handCenter) / 0.5 + 0.5;

    // Soft offset shadow (42%) cast onto paper outside the hole
    float outsidePaper = 1.0 - holeMask;
    if (outsidePaper > 0.001) {
      vec2 shUv = huv + vec2(-0.024, 0.028);
      float sh = 0.0;
      sh += sampleHandAlpha(shUv) * 0.36;
      sh += sampleHandAlpha(shUv + vec2(0.012, 0.008)) * 0.16;
      sh += sampleHandAlpha(shUv + vec2(-0.012, 0.008)) * 0.16;
      sh += sampleHandAlpha(shUv + vec2(0.008, -0.012)) * 0.16;
      sh += sampleHandAlpha(shUv + vec2(-0.008, -0.012)) * 0.16;
      col *= 1.0 - sh * 0.42 * outsidePaper * handProg;
    }

    float hAlpha = sampleHandAlpha(huv) * handProg;
    if (hAlpha > 0.001) {
      vec3 handRgb = texture2D(uHandTex, huv).rgb;
      // Shaded to 62% inside the hole, fully lit outside over the paper
      float litFactor = mix(0.62, 1.0, smoothstep(-0.018, 0.018, -field));
      col = mix(col, handRgb * litFactor, hAlpha);
    }
  }

  // 8. Animated film grain (+-0.9%)
  float grainTime = fract(uTime * 19.37) * motionScale;
  float grain = (hash12(gl_FragCoord.xy + grainTime * 173.0) - 0.5) * 0.018;
  col = clamp(col + grain, 0.0, 1.0);

  gl_FragColor = vec4(col, 1.0);
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('Halden WebGL shader compile error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function loadImageTexture(
  gl: WebGLRenderingContext,
  url: string
): Promise<{ texture: WebGLTexture; aspect: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      const texture = gl.createTexture();
      if (!texture) {
        reject(new Error('Failed to create WebGL texture'));
        return;
      }
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      const aspect = img.naturalWidth > 0 && img.naturalHeight > 0
        ? img.naturalWidth / img.naturalHeight
        : 16 / 9;
      resolve({ texture, aspect });
    };
    img.onerror = () => reject(new Error(`Failed to load texture: ${url}`));
    img.src = url;
  });
}

function createPlaceholderTexture(gl: WebGLRenderingContext, rgba: [number, number, number, number]): WebGLTexture | null {
  const tex = gl.createTexture();
  if (!tex) return null;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array(rgba)
  );
  return tex;
}

function detectSoftwareWebGL(gl: WebGLRenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (/swiftshader|llvmpipe|software|mesa offscreen|angle.*swiftshader/i.test(renderer)) {
        return true;
      }
    }
  } catch {
    // Ignore extension errors
  }
  return false;
}

export class TornPaperWebGL {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private options: TornPaperRendererOptions;
  private tearState: TearFieldState;
  private rafId: number | null = null;
  private timerId: number | null = null;
  private isVisible = true;
  private isDisposed = false;
  private texturesReady = false;
  private readyTimestamp = 0;
  private visibleSince = 0;
  private isSoftware = false;
  private reducedMotion = false;
  private hasInteracted = false;

  private skyTex: WebGLTexture | null = null;
  private underTex: WebGLTexture | null = null;
  private handTex: WebGLTexture | null = null;
  private topAspect = 16 / 9;
  private underAspect = 16 / 9;

  private pointerTarget = { x: 0, y: 0 };
  private pointerSmooth = { x: 0, y: 0 };
  private liveCursorRadius = 0;
  private tearBuffer = new Float32Array(MAX_CURSOR_TEARS * 3);

  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private observer: IntersectionObserver | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor(options: TornPaperRendererOptions) {
    this.options = options;
    this.canvas = options.canvas;
    this.tearState = new TearFieldState(
      options.mode === 'hero' ? HERO_TEAR_CONFIG : NIGHT_TEAR_CONFIG
    );
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  public init(): boolean {
    const gl =
      (this.canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      }) as WebGLRenderingContext | null) ||
      (this.canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (!gl) {
      this.options.onFallback?.();
      return false;
    }

    this.gl = gl;
    this.isSoftware = detectSoftwareWebGL(gl);

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vs || !fs) {
      this.options.onFallback?.();
      return false;
    }

    const program = gl.createProgram();
    if (!program) {
      this.options.onFallback?.();
      return false;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Halden WebGL program link error:', gl.getProgramInfoLog(program));
      this.options.onFallback?.();
      return false;
    }
    this.program = program;
    gl.useProgram(program);

    // Full-screen quad
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    // Cache uniform locations
    const names = [
      'uSkyTex',
      'uUnderTex',
      'uHandTex',
      'uResolution',
      'uTime',
      'uOpen',
      'uSweep',
      'uMode',
      'uHasHand',
      'uReducedMotion',
      'uPointerNorm',
      'uLiveCursor',
      'uTears',
      'uTopAspect',
      'uUnderAspect',
    ];
    for (const name of names) {
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }

    // Bind texture units
    gl.uniform1i(this.uniforms.uSkyTex, 0);
    gl.uniform1i(this.uniforms.uUnderTex, 1);
    gl.uniform1i(this.uniforms.uHandTex, 2);

    // Create transparent 1x1 fallback hand texture for night mode
    this.handTex = createPlaceholderTexture(gl, [0, 0, 0, 0]);

    this.resize();
    this.bindEvents();
    this.loadTextures();
    return true;
  }

  private async loadTextures(): Promise<void> {
    if (!this.gl) return;
    try {
      const loads: Promise<void>[] = [
        loadImageTexture(this.gl, this.options.topTextureUrl).then(({ texture, aspect }) => {
          this.skyTex = texture;
          this.topAspect = aspect;
        }),
        loadImageTexture(this.gl, this.options.underTextureUrl).then(({ texture, aspect }) => {
          this.underTex = texture;
          this.underAspect = aspect;
        }),
      ];

      if (this.options.mode === 'hero' && this.options.handTextureUrl) {
        loads.push(
          loadImageTexture(this.gl, this.options.handTextureUrl).then(({ texture }) => {
            if (this.handTex && this.gl) {
              this.gl.deleteTexture(this.handTex);
            }
            this.handTex = texture;
          })
        );
      }

      await Promise.all(loads);
      if (this.isDisposed) return;

      this.texturesReady = true;
      const nowSec = performance.now() * 0.001;
      this.readyTimestamp = nowSec;
      this.visibleSince = nowSec;
      this.options.onReady?.();

      if (this.reducedMotion) {
        this.renderFrame(nowSec);
      } else {
        this.scheduleNext();
      }
    } catch (err) {
      console.error('Halden texture load failed:', err);
      this.options.onFallback?.();
    }
  }

  private resize = (): void => {
    if (!this.gl || this.isDisposed) return;
    const rect = this.canvas.getBoundingClientRect();
    const maxDpr = this.isSoftware ? 1 : 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.gl.viewport(0, 0, width, height);
    }
    if (this.texturesReady && this.reducedMotion) {
      this.renderFrame(performance.now() * 0.001);
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    const nowSec = performance.now() * 0.001;

    this.pointerTarget.x = (localX / rect.width) * 2 - 1;
    this.pointerTarget.y = 1 - (localY / rect.height) * 2;

    if (!this.reducedMotion) {
      const pt = clientToAspectCoords(localX, localY, rect.width, rect.height);
      this.tearState.onPointerMove(pt.x, pt.y, nowSec);
    }

    if (!this.hasInteracted) {
      this.hasInteracted = true;
      this.options.onFirstTear?.();
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    // Only drop click tears when directly clicking the canvas (not interactive UI controls)
    if (e.target !== this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    const nowSec = performance.now() * 0.001;

    if (!this.reducedMotion) {
      const pt = clientToAspectCoords(localX, localY, rect.width, rect.height);
      this.tearState.onPointerClick(pt.x, pt.y, nowSec);
    }

    if (!this.hasInteracted) {
      this.hasInteracted = true;
      this.options.onFirstTear?.();
    }
  };

  private handlePointerLeave = (): void => {
    this.tearState.onPointerLeave();
    this.pointerTarget.x = 0;
    this.pointerTarget.y = 0;
  };

  private handleTouchMove = (e: TouchEvent): void => {
    const touch = e.touches[0];
    if (!touch) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const localX = touch.clientX - rect.left;
    const localY = touch.clientY - rect.top;
    const nowSec = performance.now() * 0.001;

    this.pointerTarget.x = (localX / rect.width) * 2 - 1;
    this.pointerTarget.y = 1 - (localY / rect.height) * 2;

    if (!this.reducedMotion) {
      const pt = clientToAspectCoords(localX, localY, rect.width, rect.height);
      this.tearState.onPointerMove(pt.x, pt.y, nowSec);
    }

    if (!this.hasInteracted) {
      this.hasInteracted = true;
      this.options.onFirstTear?.();
    }
  };

  private bindEvents(): void {
    this.canvas.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    this.canvas.addEventListener('pointerdown', this.handlePointerDown, { passive: true });
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave, { passive: true });
    this.canvas.addEventListener('pointercancel', this.handlePointerLeave, { passive: true });
    this.canvas.addEventListener('touchmove', this.handleTouchMove, { passive: true });
    this.canvas.addEventListener('touchend', this.handlePointerLeave, { passive: true });

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.resize);
      this.resizeObserver.observe(this.canvas);
    }
    window.addEventListener('resize', this.resize, { passive: true });

    if (typeof IntersectionObserver !== 'undefined') {
      this.observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          const nextVisible = entry.isIntersecting;
          if (nextVisible && !this.isVisible && this.options.mode === 'night' && this.visibleSince === 0) {
            this.visibleSince = performance.now() * 0.001;
          }
          this.isVisible = nextVisible;
          if (this.isVisible && this.texturesReady && !this.reducedMotion) {
            this.scheduleNext();
          }
        },
        { threshold: 0.01 }
      );
      this.observer.observe(this.canvas);
    }
  }

  private scheduleNext(): void {
    if (this.isDisposed || !this.isVisible || !this.texturesReady || this.reducedMotion) return;
    if (this.rafId !== null || this.timerId !== null) return;

    const tick = () => {
      this.rafId = null;
      this.timerId = null;
      if (this.isDisposed || !this.isVisible) return;
      this.renderFrame(performance.now() * 0.001);
      if (this.isSoftware) {
        // Gentle frame pacing on software SwiftShader so headless Chromium stays responsive
        this.timerId = window.setTimeout(() => {
          this.timerId = null;
          if (!this.isDisposed && this.isVisible) {
            this.rafId = requestAnimationFrame(tick);
          }
        }, 48);
      } else {
        this.rafId = requestAnimationFrame(tick);
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private renderFrame(nowSec: number): void {
    const gl = this.gl;
    if (!gl || !this.program || !this.skyTex || !this.underTex) return;

    // Smooth pointer parallax & live cursor radius
    this.pointerSmooth.x += (this.pointerTarget.x - this.pointerSmooth.x) * 0.1;
    this.pointerSmooth.y += (this.pointerTarget.y - this.pointerSmooth.y) * 0.1;

    const targetLive =
      this.tearState.pointerActive && !this.reducedMotion
        ? this.tearState.config.liveCursorRadius
        : 0;
    this.liveCursorRadius += (targetLive - this.liveCursorRadius) * 0.22;

    const elapsedReady = Math.max(0, nowSec - this.readyTimestamp);
    const openFactor = computeOpeningFactor(
      elapsedReady,
      HERO_TEAR_CONFIG.openingDelay,
      HERO_TEAR_CONFIG.openingDuration,
      this.reducedMotion
    );
    const sweepFactor = computeNightSweep(
      Math.max(0, nowSec - (this.visibleSince || this.readyTimestamp)),
      NIGHT_TEAR_CONFIG.openingDelay,
      NIGHT_TEAR_CONFIG.openingDuration,
      this.reducedMotion
    );

    const packedTears = this.tearState.packUniforms(nowSec, this.tearBuffer);

    gl.useProgram(this.program);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.skyTex);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.underTex);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.handTex);

    gl.uniform2f(this.uniforms.uResolution, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uniforms.uTime, nowSec);
    gl.uniform1f(this.uniforms.uOpen, openFactor);
    gl.uniform1f(this.uniforms.uSweep, sweepFactor);
    gl.uniform1f(this.uniforms.uMode, this.options.mode === 'hero' ? 0.0 : 1.0);
    gl.uniform1f(
      this.uniforms.uHasHand,
      this.options.mode === 'hero' && this.options.handTextureUrl ? 1.0 : 0.0
    );
    gl.uniform1f(this.uniforms.uReducedMotion, this.reducedMotion ? 1.0 : 0.0);
    gl.uniform2f(this.uniforms.uPointerNorm, this.pointerSmooth.x, this.pointerSmooth.y);
    gl.uniform3f(
      this.uniforms.uLiveCursor,
      this.tearState.pointerPos.x,
      this.tearState.pointerPos.y,
      this.liveCursorRadius
    );
    gl.uniform3fv(this.uniforms.uTears, packedTears);
    gl.uniform1f(this.uniforms.uTopAspect, this.topAspect);
    gl.uniform1f(this.uniforms.uUnderAspect, this.underAspect);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  public dispose(): void {
    this.isDisposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.removeEventListener('pointercancel', this.handlePointerLeave);
    this.canvas.removeEventListener('touchmove', this.handleTouchMove);
    this.canvas.removeEventListener('touchend', this.handlePointerLeave);
    window.removeEventListener('resize', this.resize);
    this.resizeObserver?.disconnect();
    this.observer?.disconnect();

    if (this.gl) {
      if (this.skyTex) this.gl.deleteTexture(this.skyTex);
      if (this.underTex) this.gl.deleteTexture(this.underTex);
      if (this.handTex) this.gl.deleteTexture(this.handTex);
      if (this.program) this.gl.deleteProgram(this.program);
    }
  }
}
