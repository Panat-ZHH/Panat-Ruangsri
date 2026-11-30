// Shared building blocks for the Software Projects 3D scenes (phase 3). Owned by the 3D engine helper.
// Scene helpers may IMPORT these but not edit this file; put extra helpers inside your own scene file.
// Notes (engine helper): the shader helpers honour scene fog (depth fade into the void along the rail) and write
// sRGB output like the built-in materials, so colours match the CSS (iridescent stops, chapter tokens).
// Phase 4: the chapter is a DARK VOID (#07080b, see story-motion.css [data-chapter="software"]). All helpers
// default to LIGHT ink (hairlines, outlined letters, mono labels); makeBlueprintGrid now draws a faint
// star-dust backdrop instead of the paper grid (name kept for the scenes).
import * as THREE from 'three';

export const IRIS_STOPS = ['#6a5cff', '#39c8ff', '#7dff8a', '#ffe14d', '#ff5fa8', '#8b5cff'];
/** Light "ink" for hairlines/labels on the dark void (was #0a0c0e on paper in phase 3). */
export const INK = new THREE.Color('#e9ebee');
export const INK_CSS = '#e9ebee';
/** The void: clear colour + fog colour of the chapter (CSS --void). */
export const VOID = new THREE.Color('#07080b');
export const VOID_CSS = '#07080b';
/** Dark chip colour for mono labels with a light background, and device bodies. */
export const CHIP_CSS = '#07080b';
/** @deprecated phase 3 lab paper – kept for compatibility, now the void colour. */
export const LAB = VOID;

/** Frame-rate independent exponential smoothing. */
export function damp(current: number, target: number, lambda: number, dt: number) {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Smoothstep on [a,b]. */
export const ramp = (v: number, a: number, b: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const MONO = '"JetBrains Mono", "SFMono-Regular", ui-monospace, Menlo, monospace';
const SANS = '"Inter", "Helvetica Neue", Arial, sans-serif';

/**
 * Giant OUTLINED text (e.g. "01", "WA") as a transparent plane. Width in world units; height follows the text.
 * stroke = outline colour; fill optional (default transparent).
 */
export function makeOutlinedText(text: string, opts: { width: number; stroke?: string; fill?: string; lineWidth?: number; weight?: number; font?: 'sans' | 'mono'; opacity?: number } ) {
  const { width, stroke = 'rgba(233,235,238,.5)', fill, lineWidth = 3, weight = 600, font = 'sans', opacity = 1 } = opts;
  const px = 360;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const family = font === 'mono' ? MONO : SANS;
  ctx.font = `${weight} ${px}px ${family}`;
  const metrics = ctx.measureText(text);
  const pad = 24;
  canvas.width = Math.ceil(metrics.width + pad * 2);
  canvas.height = Math.ceil(px * 0.9 + pad * 2);
  ctx.font = `${weight} ${px}px ${family}`;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (fill) { ctx.fillStyle = fill; ctx.fillText(text, pad, canvas.height / 2); }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.strokeText(text, pad, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const height = width * (canvas.height / canvas.width);
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.userData.dispose = () => { texture.dispose(); material.dispose(); mesh.geometry.dispose(); };
  return mesh;
}

/** Small mono label (e.g. "— 01 / Projects") as a plane. height in world units. */
export function makeMonoLabel(text: string, opts: { height?: number; color?: string; background?: string } = {}) {
  const { height = 0.28, color = INK_CSS, background } = opts;
  const px = 64;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  ctx.font = `500 ${px}px ${MONO}`;
  const w = Math.ceil(ctx.measureText(text).width + px * 0.6);
  canvas.width = w; canvas.height = Math.ceil(px * 1.5);
  if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.font = `500 ${px}px ${MONO}`;
  ctx.fillStyle = color; ctx.textBaseline = 'middle';
  ctx.fillText(text, px * 0.3, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(height * (canvas.width / canvas.height), height), material);
  mesh.userData.dispose = () => { texture.dispose(); material.dispose(); mesh.geometry.dispose(); };
  return mesh;
}

/** Animated iridescent material (same stops as the quote bar). Update material.uniforms.uTime.value each frame. */
export function makeIridescentMaterial(opts: { opacity?: number; angle?: number; scale?: number } = {}) {
  const colors = IRIS_STOPS.map((c) => new THREE.Color(c));
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uTime: { value: 0 },
      uOpacity: { value: opts.opacity ?? 1 },
      uAngle: { value: opts.angle ?? 1.95 },
      uScale: { value: opts.scale ?? 2.2 },
      uColors: { value: colors },
    },
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vView;
      #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vView = normalize(-mvPosition.xyz); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `uniform float uTime; uniform float uOpacity; uniform float uAngle; uniform float uScale; uniform vec3 uColors[6];
      varying vec2 vUv; varying vec3 vN; varying vec3 vView;
      #include <fog_pars_fragment>
      vec3 band(float t){ t = fract(t) * 6.0; int i = int(floor(t)); float f = fract(t);
        vec3 a = uColors[0]; vec3 b = uColors[1];
        for (int k = 0; k < 6; k++) { if (k == i) { a = uColors[k]; b = uColors[k == 5 ? 0 : k + 1]; } }
        return mix(a, b, smoothstep(0.0, 1.0, f)); }
      void main(){ vec2 d = vec2(cos(uAngle), sin(uAngle));
        float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vView))), 1.5);
        float t = dot(vUv, d) * uScale + uTime * 0.06 + fres * 0.35;
        vec3 col = band(t);
        col = mix(col, vec3(1.0), 0.18 * (1.0 - vUv.y));
        gl_FragColor = vec4(col, uOpacity);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

/**
 * Backdrop plane behind a scene. Phase 3 drew the lab-paper blueprint grid here; phase 4 (dark void) draws a sparse,
 * faint field of light star-dust specks (hashed per cell, slowly twinkling) with soft edges – no grid lines.
 * Signature unchanged. `color` = speck colour (light by default), `cell` = speck spacing, `background` ignored.
 * Animate twinkle by setting material.uniforms.uTime.value (optional; static is fine).
 */
export function makeBlueprintGrid(opts: { width: number; height: number; cell?: number; color?: string; background?: string; opacity?: number }) {
  const { width, height, cell = 0.5, color = INK_CSS, opacity = 1 } = opts;
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uSize: { value: new THREE.Vector2(width, height) },
      uCell: { value: cell * 1.6 },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `varying vec2 vUv;
      #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `uniform vec2 uSize; uniform float uCell; uniform vec3 uColor; uniform float uOpacity; uniform float uTime; varying vec2 vUv;
      #include <fog_pars_fragment>
      float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main(){ vec2 p = vUv * uSize / uCell; vec2 id = floor(p); vec2 f = fract(p) - 0.5;
        float h = hash(id);
        float keep = step(0.9, h);                                   // ~10 % of the cells carry a speck
        vec2 o = (vec2(hash(id + 7.1), hash(id + 3.7)) - 0.5) * 0.6;   // jitter inside the cell
        float r = length(f - o);
        float px = fwidth(p.x);
        float size = mix(0.02, 0.06, hash(id + 1.3));
        float dotA = 1.0 - smoothstep(size, size + px * 1.5, r);
        float tw = 0.55 + 0.45 * sin(uTime * (0.4 + h) + h * 40.0);
        float edge = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x) * smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
        float a = dotA * keep * tw * edge * 0.5;
        gl_FragColor = vec4(uColor, a * uOpacity);
        #include <colorspace_fragment>
        #ifdef USE_FOG
          float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
          gl_FragColor.a *= 1.0 - fogFactor;
        #endif
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.userData.dispose = () => { material.dispose(); mesh.geometry.dispose(); };
  return mesh;
}

/** Crosshair / registration mark (+ with a small circle) made of hairlines. */
export function makeCrosshair(size = 0.5, color = INK_CSS, opacity = 0.6) {
  const s = size / 2;
  const pts: number[] = [-s, 0, 0, s, 0, 0, 0, -s, 0, 0, s, 0];
  const r = size * 0.22; const seg = 24;
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2; const a1 = ((i + 1) / seg) * Math.PI * 2;
    pts.push(Math.cos(a0) * r, Math.sin(a0) * r, 0, Math.cos(a1) * r, Math.sin(a1) * r, 0);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const lines = new THREE.LineSegments(geometry, material);
  lines.userData.dispose = () => { geometry.dispose(); material.dispose(); };
  return lines;
}

/** Straight hairlines (e.g. rulers, guides). points = [[x1,y1,z1,x2,y2,z2], …]. */
export function makeHairlines(segments: number[][], color = INK_CSS, opacity = 0.25) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(segments.flat(), 3));
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const lines = new THREE.LineSegments(geometry, material);
  lines.userData.dispose = () => { geometry.dispose(); material.dispose(); };
  return lines;
}

/**
 * A floating device with a screenshot: 'browser' (thin chrome bar), 'laptop' (screen + base) or 'phone' (rounded body).
 * width = screen width in world units; height follows the texture aspect (pass aspect = w/h of the image).
 * Returns a group whose child named "screen" carries the texture.
 */
export function makeDevice(kind: 'browser' | 'laptop' | 'phone', texture: THREE.Texture, opts: { width: number; aspect: number; body?: string; lowPower?: boolean }) {
  const { width, aspect, body = '#16181d', lowPower = false } = opts;
  const h = width / aspect;
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const bodyMat = new THREE.MeshStandardMaterial({ color: body, metalness: 0.6, roughness: 0.35 });
  const screenMat = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  disposables.push(bodyMat, screenMat);
  const bezel = kind === 'phone' ? width * 0.05 : width * 0.018;
  const depth = kind === 'phone' ? width * 0.09 : width * 0.025;
  const shell = kind === 'phone'
    ? roundedBox(width + bezel * 2, h + bezel * 2, depth, width * 0.14, lowPower ? 4 : 8)
    : new THREE.BoxGeometry(width + bezel * 2, h + bezel * 2 + (kind === 'browser' ? width * 0.04 : 0), depth);
  disposables.push(shell);
  const shellMesh = new THREE.Mesh(shell, bodyMat);
  shellMesh.position.z = -depth / 2 - 0.001;
  if (kind === 'browser') shellMesh.position.y = width * 0.02;
  group.add(shellMesh);
  const screenGeo = new THREE.PlaneGeometry(width, h);
  disposables.push(screenGeo);
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.name = 'screen';
  group.add(screen);
  if (kind === 'laptop') {
    const baseGeo = new THREE.BoxGeometry(width * 1.12, width * 0.025, width * 0.7);
    disposables.push(baseGeo);
    const base = new THREE.Mesh(baseGeo, bodyMat);
    base.position.set(0, -h / 2 - bezel, width * 0.35);
    group.add(base);
  }
  group.userData.dispose = () => disposables.forEach((d) => d.dispose());
  return group;
}

function roundedBox(w: number, h: number, d: number, r: number, seg: number) {
  const shape = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  shape.moveTo(x + r, y); shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: seg });
  geo.translate(0, 0, -d / 2);
  return geo;
}

/** Dispose every child that registered userData.dispose (all helpers above do). */
export function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => { const fn = o.userData?.dispose; if (typeof fn === 'function') fn(); });
}
