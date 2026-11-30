// Scene 03 – Grenadier Trainer (phase 3, part p3-scene-b).
// "Field": a hairline topographic terrain (swisstopo-like stacked contours) with the 5 km march route drawn in
// the accent colour, four floating phones that rise out of the terrain (each one screen of the desktop shot,
// mapped via UV crops), and a stopwatch ring behind them – the scene's single iridescent element – whose arc
// sweeps with scroll. Giant outlined "03" and the blueprint grid sit far back.
// Animates only from FrameState (local / presence / pointer / time). No per-frame allocations.
import type * as T from 'three';
import type { SceneFactory } from '../types';
import {
  makeBlueprintGrid, makeDevice, makeHairlines, makeIridescentMaterial, makeMonoLabel,
  makeOutlinedText, clamp01, damp, ramp,
} from '../shared';

/** Phone screens inside /story/projects/grenadier-trainer.webp (1600×1000), measured in pixels. */
const SHOT_W = 1600, SHOT_H = 1000;
const PHONE_X = [16, 417, 818, 1219];
const PHONE_W = 366, PHONE_Y0 = 104, PHONE_Y1 = 896;
const PHONE_LABELS = ['fig. 03.1 — countdown', 'fig. 03.2 — test mode', 'fig. 03.3 — push-ups', 'fig. 03.4 — leaderboard'];
const FALLBACK_ACCENT = '#8fb51c';

/** Smooth deterministic height field (0…~1.3). */
function height(x: number, z: number) {
  return (
    1.05 * Math.exp(-((x - 2.4) ** 2 + (z + 1.6) ** 2) / 7) +
    0.75 * Math.exp(-((x + 2.6) ** 2 + (z - 0.4) ** 2) / 4.5) +
    0.55 * Math.exp(-((x - 6.5) ** 2 + (z - 1.5) ** 2) / 3) +
    0.12 * Math.sin(0.9 * x + 0.4 * z) * Math.cos(0.7 * z - 0.3 * x) + 0.12
  );
}

/** "+" with a small circle (same mark as shared makeCrosshair), as raw segments so it can be merged. */
function crosshairSegments(x: number, y: number, z: number, size: number) {
  const s = size / 2, r = size * 0.22, seg = 24;
  const out: number[][] = [[x - s, y, z, x + s, y, z], [x, y - s, z, x, y + s, z]];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
    out.push([x + Math.cos(a0) * r, y + Math.sin(a0) * r, z, x + Math.cos(a1) * r, y + Math.sin(a1) * r, z]);
  }
  return out;
}

const create: SceneFactory = async (ctx) => {
  const { THREE, project, lowPower } = ctx;
  const accent = ctx.accent.r > 0.99 && ctx.accent.g > 0.99 && ctx.accent.b > 0.99 ? new THREE.Color(FALLBACK_ACCENT) : ctx.accent.clone();
  const own: { dispose: () => void }[] = [];

  const group = new THREE.Group();
  /** Pointer-tilted rig; layers inside sit at different depths so the tilt reads as parallax. */
  const rig = new THREE.Group();
  group.add(rig);

  // ── Back layers: grid + outlined number ───────────────────────────────────────────────────────────
  const grid = makeBlueprintGrid({ width: 46, height: 28, cell: 0.5, opacity: 0.9 });
  grid.position.set(0, 0, -8);
  group.add(grid);
  const gridMat = grid.material as T.ShaderMaterial;

  const num = makeOutlinedText(project.index, { width: 12.5, stroke: 'rgba(233,235,238,.42)', lineWidth: 2.5, weight: 700 });
  num.position.set(2.6, 0.5, -6.2);
  rig.add(num);
  const numMat = num.material as T.MeshBasicMaterial;

  // ── Terrain: stacked hairline contours (one draw call) ────────────────────────────────────────────
  const terrain = new THREE.Group();
  terrain.position.set(0.9, -3.05, -0.6);
  terrain.rotation.x = 0.16;
  rig.add(terrain);
  const AMP = 1.25;
  const X0 = -8.5, X1 = 10, Z0 = -7, Z1 = 4.2;
  const NX = lowPower ? 56 : 92, NZ = lowPower ? 34 : 56;
  const LEVELS = lowPower ? 10 : 14;
  const CX = 1.2, CZ = -1.2, RMAX = 9.5;
  const contourGeo = new THREE.BufferGeometry();
  own.push(contourGeo);
  {
    const vals = new Float32Array((NX + 1) * (NZ + 1));
    const dx = (X1 - X0) / NX, dz = (Z1 - Z0) / NZ;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) vals[j * (NX + 1) + i] = height(X0 + i * dx, Z0 + j * dz);
    const pos: number[] = [], rad: number[] = [], wgt: number[] = [];
    const ex = [0, 0, 0, 0], ez = [0, 0, 0, 0];
    const push = (a: number, b: number, y: number, w: number) => {
      pos.push(ex[a], y, ez[a], ex[b], y, ez[b]);
      rad.push(Math.hypot(ex[a] - CX, ez[a] - CZ) / RMAX, Math.hypot(ex[b] - CX, ez[b] - CZ) / RMAX);
      wgt.push(w, w);
    };
    for (let l = 1; l <= LEVELS; l++) {
      const L = (l / (LEVELS + 1)) * 1.35;
      const y = L * AMP;
      const w = l % 5 === 0 ? 1 : 0.5;
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
        const a = vals[j * (NX + 1) + i], b = vals[j * (NX + 1) + i + 1];
        const c = vals[(j + 1) * (NX + 1) + i + 1], d = vals[(j + 1) * (NX + 1) + i];
        const k = (a > L ? 1 : 0) | (b > L ? 2 : 0) | (c > L ? 4 : 0) | (d > L ? 8 : 0);
        if (k === 0 || k === 15) continue;
        const x = X0 + i * dx, z = Z0 + j * dz;
        ex[0] = x + dx * ((L - a) / (b - a)); ez[0] = z;              // a-b
        ex[1] = x + dx; ez[1] = z + dz * ((L - b) / (c - b));         // b-c
        ex[2] = x + dx * ((L - d) / (c - d)); ez[2] = z + dz;         // d-c
        ex[3] = x; ez[3] = z + dz * ((L - a) / (d - a));              // a-d
        switch (k) {
          case 1: case 14: push(3, 0, y, w); break;
          case 2: case 13: push(0, 1, y, w); break;
          case 3: case 12: push(3, 1, y, w); break;
          case 4: case 11: push(1, 2, y, w); break;
          case 6: case 9: push(0, 2, y, w); break;
          case 7: case 8: push(3, 2, y, w); break;
          case 5: push(3, 0, y, w); push(1, 2, y, w); break;
          case 10: push(0, 1, y, w); push(2, 3, y, w); break;
        }
      }
    }
    contourGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    contourGeo.setAttribute('aR', new THREE.Float32BufferAttribute(rad, 1));
    contourGeo.setAttribute('aW', new THREE.Float32BufferAttribute(wgt, 1));
  }
  const contourMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uReveal: { value: 0 }, uOpacity: { value: 0.55 }, uColor: { value: new THREE.Color('#e9ebee') } },
    vertexShader: /* glsl */ `attribute float aR; attribute float aW; varying float vR; varying float vW;
      void main(){ vR = aR; vW = aW; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `uniform float uReveal; uniform float uOpacity; uniform vec3 uColor; varying float vR; varying float vW;
      void main(){ float edge = 1.0 - smoothstep(0.62, 1.0, vR);
        float rev = 1.0 - smoothstep(uReveal - 0.08, uReveal, vR);
        float a = vW * edge * rev * uOpacity; if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a); }`,
  });
  own.push(contourMat);
  const contours = new THREE.LineSegments(contourGeo, contourMat);
  terrain.add(contours);

  // ── March route (accent ribbon on the terrain surface) + head marker ─────────────────────────────
  const ROUTE_N = lowPower ? 90 : 160;
  const routePts = new Float32Array(ROUTE_N * 3);
  for (let i = 0; i < ROUTE_N; i++) {
    const t = i / (ROUTE_N - 1);
    const x = -2.0 + 7.6 * t + 0.25 * Math.sin(t * 17.0);
    const z = 2.55 - 1.5 * t + 0.32 * Math.sin(t * 11.0 + 0.6) + 0.12 * Math.sin(t * 31.0);
    routePts[i * 3] = x; routePts[i * 3 + 1] = height(x, z) * AMP + 0.03; routePts[i * 3 + 2] = z;
  }
  const routeGeo = new THREE.BufferGeometry();
  {
    const verts = new Float32Array(ROUTE_N * 2 * 3);
    const idx: number[] = [];
    const W = 0.045;
    for (let i = 0; i < ROUTE_N; i++) {
      const a = Math.max(0, i - 1), b = Math.min(ROUTE_N - 1, i + 1);
      let tx = routePts[b * 3] - routePts[a * 3], tz = routePts[b * 3 + 2] - routePts[a * 3 + 2];
      const len = Math.hypot(tx, tz) || 1; tx /= len; tz /= len;
      const nx = -tz * W, nz = tx * W;
      verts.set([routePts[i * 3] + nx, routePts[i * 3 + 1], routePts[i * 3 + 2] + nz, routePts[i * 3] - nx, routePts[i * 3 + 1], routePts[i * 3 + 2] - nz], i * 6);
      if (i < ROUTE_N - 1) { const v = i * 2; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
    }
    routeGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    routeGeo.setIndex(idx);
  }
  const routeMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
  const route = new THREE.Mesh(routeGeo, routeMat);
  route.renderOrder = 2;
  terrain.add(route);
  own.push(routeGeo, routeMat);
  const headGeo = new THREE.SphereGeometry(0.09, lowPower ? 10 : 16, lowPower ? 8 : 12);
  const headMat = new THREE.MeshBasicMaterial({ color: '#e9ebee', toneMapped: false });
  const head = new THREE.Mesh(headGeo, headMat);
  terrain.add(head);
  own.push(headGeo, headMat);
  const routeLabel = makeMonoLabel('5 km march · 20 kg', { height: 0.14 });
  routeLabel.position.set(routePts[0] + (routeLabel.geometry as T.PlaneGeometry).parameters.width / 2, routePts[1] + 0.32, routePts[2]);
  terrain.add(routeLabel);
  const routeLabelMat = routeLabel.material as T.MeshBasicMaterial;

  // ── Stopwatch ring (the iridescent element) + ticks + hand ───────────────────────────────────────
  const ring = new THREE.Group();
  ring.position.set(0.55, 0.05, -2.2);
  rig.add(ring);
  const R = 2.6;
  const RING_SEG = lowPower ? 96 : 180;
  const ringGeo = new THREE.RingGeometry(R - 0.075, R + 0.075, RING_SEG, 1, Math.PI / 2, Math.PI * 2);
  const ringMat = makeIridescentMaterial({ scale: 1.4, angle: 0.6 });
  const arc = new THREE.Mesh(ringGeo, ringMat);
  arc.scale.x = -1; // clockwise sweep from 12 o'clock
  ring.add(arc);
  own.push(ringGeo, ringMat);
  const tickSegs: number[][] = [];
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, major = i % 5 === 0;
    const r0 = R + 0.17, r1 = R + (major ? 0.42 : 0.27);
    tickSegs.push([Math.sin(a) * r0, Math.cos(a) * r0, 0, Math.sin(a) * r1, Math.cos(a) * r1, 0]);
  }
  // inner hairline circle
  const CIRC = 96;
  for (let i = 0; i < CIRC; i++) {
    const a0 = (i / CIRC) * Math.PI * 2, a1 = ((i + 1) / CIRC) * Math.PI * 2;
    tickSegs.push([Math.sin(a0) * (R - 0.2), Math.cos(a0) * (R - 0.2), 0, Math.sin(a1) * (R - 0.2), Math.cos(a1) * (R - 0.2), 0]);
  }
  const ticks = makeHairlines(tickSegs, '#e9ebee', 0.5);
  ring.add(ticks);
  const ticksMat = ticks.material as T.LineBasicMaterial;
  const hand = makeHairlines([[0, -0.35, 0, 0, R - 0.25, 0]], '#e9ebee', 0.8);
  hand.position.z = 0.01;
  ring.add(hand);
  const handMat = hand.material as T.LineBasicMaterial;
  const ringLabel = makeMonoLabel('test mode · stopwatch · grade', { height: 0.19 });
  ringLabel.position.set(R * 0.72 + 0.45 + (ringLabel.geometry as T.PlaneGeometry).parameters.width / 2, R * 0.72 + 0.4, 0);
  ring.add(ringLabel);
  const ringLabelMat = ringLabel.material as T.MeshBasicMaterial;

  // ── Four phones (UV crops of the shot) ──────────────────────────────────────────────────────────
  const tex = await ctx.loadTexture(project.shot.src);
  const PH = 3.25, PW = PH * (PHONE_W / (PHONE_Y1 - PHONE_Y0));
  const BASE_X = [-1.7, -0.01, 1.68, 3.37];
  const BASE_Z = [0.65, 0.15, 0.15, 0.65];
  const BASE_RY = [0.26, 0.08, -0.08, -0.26];
  const BASE_Y = -0.15;
  const phones: T.Group[] = [];
  const phoneLabels: T.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const dev = makeDevice('phone', tex, { width: PW, aspect: PW / PH, lowPower });
    const screen = dev.getObjectByName('screen') as T.Mesh;
    const uv = screen.geometry.getAttribute('uv') as T.BufferAttribute;
    const u0 = PHONE_X[i] / SHOT_W, u1 = (PHONE_X[i] + PHONE_W) / SHOT_W;
    const v0 = 1 - PHONE_Y1 / SHOT_H, v1 = 1 - PHONE_Y0 / SHOT_H;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) < 0.5 ? u0 : u1, uv.getY(k) < 0.5 ? v0 : v1);
    uv.needsUpdate = true;
    const holder = new THREE.Group();
    holder.add(dev);
    const label = makeMonoLabel(PHONE_LABELS[i], { height: 0.15 });
    label.position.set(-PW / 2 + (label.geometry as T.PlaneGeometry).parameters.width / 2 - 0.02, -PH / 2 - 0.42, 0);
    holder.add(label);
    rig.add(holder);
    phones.push(holder);
    phoneLabels.push(label);
  }

  // ── Marks, hairlines, labels ────────────────────────────────────────────────────────────────────
  const title = makeMonoLabel(`— ${project.index} / ${project.name}`, { height: 0.24 });
  title.position.set(-2.95 + (title.geometry as T.PlaneGeometry).parameters.width / 2, 2.95, 0.3);
  rig.add(title);
  const coord = makeMonoLabel('GPS track · swisstopo map', { height: 0.16 });
  coord.position.set(4.4 - (coord.geometry as T.PlaneGeometry).parameters.width / 2, -3.28, 1.2);
  rig.add(coord);
  // Rulers + two registration crosshairs merged into one LineSegments (keeps the scene under 30 draw calls).
  const guides = makeHairlines([
    [-2.95, 2.7, 0.3, 4.5, 2.7, 0.3],           // top ruler under the title
    [4.5, 2.7, 0.3, 4.5, 2.35, 0.3],
    [-2.95, -3.05, 1.2, 4.4, -3.05, 1.2],       // bottom ruler
    [-2.95, -3.05, 1.2, -2.95, -2.8, 1.2],
    ...crosshairSegments(5.1, 2.6, -1.2, 0.5),
    ...crosshairSegments(0.55, 0.05, -2.18, 0.36),
  ], '#e9ebee', 0.45);
  rig.add(guides);
  const guidesMat = guides.material as T.LineBasicMaterial;
  const fadeMats: (T.Material & { opacity: number })[] = [
    title.material as T.MeshBasicMaterial, coord.material as T.MeshBasicMaterial,
    ...phoneLabels.map((l) => l.material as T.MeshBasicMaterial),
  ];
  const fadeBase = fadeMats.map((m) => m.opacity);

  // ── Frame ───────────────────────────────────────────────────────────────────────────────────────
  let tiltX = 0, tiltY = 0;
  const focus = [0, 0, 0, 0];
  return {
    group,
    update(s) {
      const p = s.presence;
      // Fully gone: skip every draw call of this scene.
      rig.visible = grid.visible = p > 0.001;
      if (!rig.visible) return;
      const enter = ramp(p, 0.02, 0.9);
      // Pointer: whole rig tilts; layers at different z give parallax.
      tiltY = damp(tiltY, s.pointer.x * 0.12, 6, s.dt);
      tiltX = damp(tiltX, -s.pointer.y * 0.07, 6, s.dt);
      rig.rotation.y = tiltY + (0.5 - clamp01(s.local)) * 0.08;
      rig.rotation.x = tiltX;

      gridMat.uniforms.uOpacity.value = 0.9 * enter;
      numMat.opacity = ramp(p, 0.15, 0.85);
      num.scale.setScalar(0.86 + 0.14 * ramp(p, 0, 1));
      num.position.x = 2.6 + (0.5 - s.local) * 0.9;

      contourMat.uniforms.uReveal.value = 1.15 * ramp(p, 0.0, 0.95);
      const march = ramp(s.local, 0.08, 0.92);
      const segs = Math.max(0, Math.floor(march * (ROUTE_N - 1)));
      routeGeo.setDrawRange(0, segs * 6);
      routeMat.opacity = enter;
      const hi = Math.min(ROUTE_N - 1, segs) * 3;
      head.position.set(routePts[hi], routePts[hi + 1] + 0.06 + Math.sin(s.time * 3) * 0.02, routePts[hi + 2]);
      head.visible = segs > 0;
      routeLabelMat.opacity = ramp(march, 0.02, 0.2) * enter;

      // Stopwatch: arc sweeps through the segment, hand ticks like a stopwatch (idle time) on top.
      const sweep = ramp(s.local, 0.0, 1.0);
      ringGeo.setDrawRange(0, Math.floor(sweep * RING_SEG) * 6);
      ringMat.uniforms.uTime.value = s.time;
      ringMat.uniforms.uOpacity.value = enter;
      ring.scale.setScalar(0.82 + 0.18 * enter);
      ring.rotation.z = (1 - enter) * 0.6;
      hand.rotation.z = -(sweep * Math.PI * 2 + s.time * 0.35);
      ticksMat.opacity = 0.5 * enter; handMat.opacity = 0.8 * enter;
      ringLabelMat.opacity = ramp(p, 0.4, 1);

      // Phones rise out of the terrain one after another, then a focus walks along them with scroll.
      // Leaving: the row parts like a gate so the camera can fly on through the middle.
      const gate = ramp(s.local, 0.78, 1.3);
      for (let i = 0; i < 4; i++) {
        const t = ramp(p, 0.05 + i * 0.09, 0.62 + i * 0.09);
        const center = 0.14 + i * 0.24;
        const fTarget = 1 - clamp01(Math.abs(s.local - center) / 0.17);
        focus[i] = damp(focus[i], fTarget * fTarget * (3 - 2 * fTarget), 7, s.dt);
        const ph = phones[i];
        const bob = Math.sin(s.time * 0.8 + i * 1.3) * 0.04;
        const side = i < 2 ? -1 : 1;
        const gx = side * gate * (i === 0 || i === 3 ? 4.2 : 2.6);
        ph.position.set(BASE_X[i] + gx, BASE_Y - (1 - t) * 6.2 + focus[i] * 0.22 + bob, BASE_Z[i] - (1 - t) * 1.5 + focus[i] * 0.85 - gate * 1.2);
        ph.rotation.set(-(1 - t) * 1.15, BASE_RY[i] * (0.6 + 0.4 * t) + s.pointer.x * 0.03 * (i - 1.5), (1 - t) * (i - 1.5) * 0.12);
      }

      guidesMat.opacity = 0.45 * enter;
      for (let i = 0; i < fadeMats.length; i++) fadeMats[i].opacity = fadeBase[i] * ramp(p, 0.3, 1);
    },
    dispose() {
      own.forEach((d) => d.dispose());
    },
  };
};

export default create;
