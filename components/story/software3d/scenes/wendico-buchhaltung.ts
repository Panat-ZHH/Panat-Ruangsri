// Scene 05 – Wendico Buchhaltung (phase 3). "Ledger in space": the dashboard shot is the main floating frame,
// the prospect-pipeline shot is cut into its six stage columns, which float in front as kanban stacks spread in
// depth, an instanced field of abstract bars rises with scroll and one iridescent goal ring sweeps open.
// It is the LAST project of the chapter, so on the way out everything collapses into a single hairline with a
// crosshair, a clean hand-over to the Founder chapter.
// Animates only from FrameState. All screenshots show the repo's demo data (see research/STORY-FACTS.md).
import type * as THREE_NS from 'three';
import type { SceneFactory } from '../types';
import {
  makeBlueprintGrid,
  makeCrosshair,
  makeDevice,
  makeHairlines,
  makeIridescentMaterial,
  makeMonoLabel,
  makeOutlinedText,
  clamp01,
  damp,
  ramp,
} from '../shared';

type T = typeof THREE_NS;

/** Wendico brand purple (sampled from public/story/founder/wendico-logo.webp). */
const WENDICO_PURPLE = '#8b3ff0';

/** Pipeline shot (1600×1000): the stage summary strip with six columns (Neu … Abgesagt). */
const STRIP = { x0: 336, x1: 1528, y0: 462, y1: 604, cols: 6 };
/** "Offene Pipeline" headline card inside the same shot. */
const HEAD = { x0: 306, x1: 1100, y0: 290, y1: 440 };

/** Plane whose UVs show only the pixel rect [x0,x1]×[y0,y1] of an image of size w×h. */
function croppedPlane(THREE: T, width: number, rect: { x0: number; x1: number; y0: number; y1: number }, w: number, h: number) {
  const aspect = (rect.x1 - rect.x0) / (rect.y1 - rect.y0);
  const geo = new THREE.PlaneGeometry(width, width / aspect);
  const uv = geo.attributes.uv as THREE_NS.BufferAttribute;
  const u0 = rect.x0 / w, u1 = rect.x1 / w, v0 = 1 - rect.y1 / h, v1 = 1 - rect.y0 / h;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0);
  uv.needsUpdate = true;
  return geo;
}

/** Rectangle outline as line-segment pairs (z = 0). */
function rectSegments(w: number, h: number, dx = 0, dy = 0, dz = 0): number[][] {
  const x0 = -w / 2 + dx, x1 = w / 2 + dx, y0 = -h / 2 + dy, y1 = h / 2 + dy;
  return [[x0, y0, dz, x1, y0, dz], [x1, y0, dz, x1, y1, dz], [x1, y1, dz, x0, y1, dz], [x0, y1, dz, x0, y0, dz]];
}

/** Deterministic pseudo random (no Math.random, so every visit looks the same). */
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Overall layout scale: keeps the hero content inside the ~10×7 box beside the text column. */
const FIT = 0.8;

const create: SceneFactory = async (ctx) => {
  const { THREE, project, lowPower } = ctx;
  const accent = ctx.accent.getHex() === 0xffffff ? new THREE.Color(WENDICO_PURPLE) : ctx.accent.clone();
  const accentCss = `#${accent.getHexString()}`;
  const own: { dispose: () => void }[] = [];

  const group = new THREE.Group();
  /** Everything that tilts with the pointer and collapses on exit. */
  const rig = new THREE.Group();
  group.add(rig);

  const [dashTex, pipeTex] = await Promise.all([ctx.loadTexture(project.shot.src), ctx.loadTexture(project.alt?.src ?? project.shot.src)]);
  const pipeW = project.alt?.width ?? 1600, pipeH = project.alt?.height ?? 1000;

  // ── Back layer: blueprint grid + giant outlined "05" ────────────────────────────────────────────────
  const grid = makeBlueprintGrid({ width: 40, height: 24, cell: 0.5, opacity: 0.9 });
  grid.position.set(-2, 0.5, -8);
  rig.add(grid);

  const num = makeOutlinedText(project.index, { width: 10.5, lineWidth: 2.5, stroke: 'rgba(233,235,238,.5)' });
  num.position.set(1.6, 2.5, -6);
  rig.add(num);
  const numMat = num.material as THREE_NS.MeshBasicMaterial;

  // ── Main frame: the dashboard ───────────────────────────────────────────────────────────────────────
  const dashW = 6.6;
  const dash = makeDevice('browser', dashTex, { width: dashW, aspect: project.shot.width / project.shot.height, lowPower });
  const dashH = dashW / (project.shot.width / project.shot.height);
  const dashBase = new THREE.Vector3(0.9, 0.85, -0.6);
  dash.rotation.set(0.02, -0.16, 0);
  rig.add(dash);

  // Registration marks on the frame corners + measurement ruler above it.
  const dashMarks = makeHairlines([
    ...rectSegments(dashW + 0.5, dashH + 0.62, 0, 0.06, -0.02),
    // tick ruler across the top edge
    [-dashW / 2, dashH / 2 + 0.55, 0, dashW / 2, dashH / 2 + 0.55, 0],
    ...Array.from({ length: 12 }, (_, i) => { const x = -dashW / 2 + (i * dashW) / 11; const t = i % 5 === 0 ? 0.16 : 0.08; return [x, dashH / 2 + 0.55, 0, x, dashH / 2 + 0.55 - t, 0]; }),
  ], '#e9ebee', 0.32);
  dash.add(dashMarks);

  // ── Kanban: the six stage columns of the pipeline, each a small stack spread in depth ─────────────
  const colPx = (STRIP.x1 - STRIP.x0) / STRIP.cols;
  const tileW = 1.0;
  const tileH = tileW / (colPx / (STRIP.y1 - STRIP.y0));
  const tileMat = new THREE.MeshBasicMaterial({ map: pipeTex, toneMapped: false, transparent: true });
  own.push(tileMat);
  // ghost cards behind each tile (hairline outlines) = the column "stack"
  const ghostGeo = new THREE.BufferGeometry();
  ghostGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    ...rectSegments(tileW, tileH, 0.07, 0.1, -0.28),
    ...rectSegments(tileW, tileH, 0.14, 0.2, -0.56),
    // stem from the tile down to the floor line
    [0, -tileH / 2, 0, 0, -tileH / 2 - 0.35, 0],
  ].flat(), 3));
  const ghostMat = new THREE.LineBasicMaterial({ color: '#e9ebee', transparent: true, opacity: 0.4, depthWrite: false });
  own.push(ghostGeo, ghostMat);

  type Col = { g: THREE_NS.Group; base: THREE_NS.Vector3; from: THREE_NS.Vector3; delay: number };
  const cols: Col[] = [];
  for (let i = 0; i < STRIP.cols; i++) {
    const rect = { x0: STRIP.x0 + i * colPx + 3, x1: STRIP.x0 + (i + 1) * colPx - 3, y0: STRIP.y0, y1: STRIP.y1 };
    const geo = croppedPlane(THREE, tileW, rect, pipeW, pipeH);
    own.push(geo);
    const g = new THREE.Group();
    const tile = new THREE.Mesh(geo, tileMat);
    g.add(tile);
    g.add(new THREE.LineSegments(ghostGeo, ghostMat));
    // staircase: front-left low → back-right high, like a funnel read left to right
    const base = new THREE.Vector3(-2.7 + i * 1.08, -2.1 + i * 0.12, 2.1 - i * 0.42);
    const from = new THREE.Vector3(base.x + 1.5 + i * 0.4, base.y - 1.2, base.z - 9 - i * 1.2);
    g.rotation.y = -0.1;
    rig.add(g);
    cols.push({ g, base, from, delay: i * 0.045 });
  }
  const kanbanLabel = makeMonoLabel('fig. 05b — pipeline · 6 stages · demo data', { height: 0.17 });
  kanbanLabel.position.set(-2.95 + (kanbanLabel.geometry as THREE_NS.PlaneGeometry).parameters.width / 2, -2.85, 2.1);
  rig.add(kanbanLabel);

  // Headline card of the pipeline floating at the front-left edge of the dashboard.
  const headGeo = croppedPlane(THREE, 2.7, HEAD, pipeW, pipeH);
  const headMat = new THREE.MeshBasicMaterial({ map: pipeTex, toneMapped: false, transparent: true });
  own.push(headGeo, headMat);
  const head = new THREE.Mesh(headGeo, headMat);
  const headBase = new THREE.Vector3(-1.75, -0.55, 1.45);
  head.rotation.y = 0.08;
  rig.add(head);
  const headH = (headGeo.parameters as { height: number }).height;
  const headFrame = makeHairlines(rectSegments(2.7 + 0.14, headH + 0.14), accentCss, 0.9);
  head.add(headFrame);

  // ── Instanced bars rising with scroll (abstract, no values) ─────────────────────────────────────────
  const bx = lowPower ? 4 : 6, bz = lowPower ? 3 : 4;
  const barGeo = new THREE.BoxGeometry(0.16, 1, 0.16);
  barGeo.translate(0, 0.5, 0);
  const barMat = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.15, roughness: 0.55 });
  own.push(barGeo, barMat);
  const bars = new THREE.InstancedMesh(barGeo, barMat, bx * bz);
  const barH: number[] = [], barPos: [number, number][] = [], barDelay: number[] = [];
  const ink = new THREE.Color('#e9ebee'), pale = new THREE.Color('#2a2f37'); // phase 4: light front row fading into the void
  const tmpColor = new THREE.Color();
  let k = 0;
  for (let z = 0; z < bz; z++) {
    for (let x = 0; x < bx; x++) {
      // a rising trend with some noise; the front row is ink, rows behind fade to pale
      const trend = 0.3 + (x / (bx - 1)) * 1.15;
      barH.push(trend * (0.55 + hash(k) * 0.6) * (1 - z * 0.12));
      barPos.push([x * 0.28, -z * 0.28]);
      barDelay.push(x * 0.03 + z * 0.05);
      const isAccent = z === 0 && x === bx - 1;
      tmpColor.copy(isAccent ? accent : ink).lerp(pale, isAccent ? 0 : z / bz);
      bars.setColorAt(k, tmpColor);
      k++;
    }
  }
  if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
  bars.position.set(3.75, -2.95, 1.2);
  bars.rotation.y = -0.32;
  bars.frustumCulled = false;
  rig.add(bars);
  const barFloor = makeHairlines([
    [-0.22, 0, 0.22, bx * 0.28 + 0.02, 0, 0.22],
    [-0.22, 0, 0.22, -0.22, 0, -bz * 0.28 - 0.02],
    ...Array.from({ length: bx }, (_, i) => [i * 0.28, 0, 0.22, i * 0.28, 0, 0.1]),
  ], '#e9ebee', 0.45);
  barFloor.position.copy(bars.position); barFloor.rotation.y = bars.rotation.y;
  rig.add(barFloor);
  const dummy = new THREE.Object3D();

  // ── The one iridescent element: a goal ring that sweeps open with scroll ───────────────────────────
  const ringR = 0.62, tubular = lowPower ? 64 : 128, radial = lowPower ? 6 : 10;
  const ringPts: THREE_NS.Vector3[] = [];
  for (let i = 0; i <= tubular; i++) {
    const a = Math.PI / 2 - (i / tubular) * Math.PI * 2; // start at 12 o'clock, clockwise
    ringPts.push(new THREE.Vector3(Math.cos(a) * ringR, Math.sin(a) * ringR, 0));
  }
  const ringCurve = new THREE.CatmullRomCurve3(ringPts, false);
  const ringGeo = new THREE.TubeGeometry(ringCurve, tubular, 0.055, radial, false);
  const iris = makeIridescentMaterial({ scale: 1.6 });
  own.push(ringGeo, iris);
  const ring = new THREE.Mesh(ringGeo, iris);
  const ringBase = new THREE.Vector3(4.6, 2.15, 0.9);
  rig.add(ring);
  const ringTrack = makeHairlines(Array.from({ length: 48 }, (_, i) => {
    const a0 = (i / 48) * Math.PI * 2, a1 = ((i + 1) / 48) * Math.PI * 2;
    return [Math.cos(a0) * ringR, Math.sin(a0) * ringR, -0.01, Math.cos(a1) * ringR, Math.sin(a1) * ringR, -0.01];
  }), '#e9ebee', 0.3);
  ring.add(ringTrack);
  const ringCross = makeCrosshair(0.34, '#e9ebee', 0.55);
  ring.add(ringCross);
  const indexPerSeg = radial * 6;

  // ── Labels, hairlines, crosshairs ──────────────────────────────────────────────────────────────────
  const title = makeMonoLabel('— 05 / Wendico Buchhaltung · fig. 05', { height: 0.24 });
  title.position.set(-2.3 + (title.geometry as THREE_NS.PlaneGeometry).parameters.width / 2, 3.55, -1.2);
  rig.add(title);
  const demo = makeMonoLabel('DEMO DATA', { height: 0.22, color: '#07080b', background: '#e9ebee' });
  demo.position.set(-2.15, 0.35, 1.6);
  rig.add(demo);
  const guides = makeHairlines([
    [-6, -2.95, 0, 6.2, -2.95, 0], // floor line under the kanban
    [-2.6, 3.3, -1.2, 3.4, 3.3, -1.2], // header rule
    [ringBase.x, ringBase.y - ringR - 0.1, ringBase.z, ringBase.x, 1.1, ringBase.z], // ring leader
  ], '#e9ebee', 0.28);
  rig.add(guides);
  const markA = makeCrosshair(0.5); markA.position.set(-2.9, 3.3, -1.2); rig.add(markA);

  // ── Exit: a single hairline + crosshair the whole scene collapses into ──────────────────────────────
  const endLine = makeHairlines([[-1, 0, 0, 1, 0, 0]], '#e9ebee', 0.85);
  const endMat = endLine.material as THREE_NS.LineBasicMaterial;
  endLine.position.set(0.6, 0.2, 0.5);
  group.add(endLine);
  const endMark = makeCrosshair(0.7, '#e9ebee', 0.9);
  const endMarkMat = endMark.material as THREE_NS.LineBasicMaterial;
  endMark.position.copy(endLine.position);
  group.add(endMark);

  // Fadeable materials (opacity scaled by the global fade).
  const fades: { m: { opacity: number }; o: number }[] = [
    grid.material as unknown as { opacity: number }, numMat, ghostMat, tileMat, headMat, dashMarks.material,
    kanbanLabel.material, headFrame.material, title.material, demo.material, guides.material,
    markA.material, ringTrack.material, ringCross.material, barFloor.material,
  ].map((m) => {
    const mm = m as unknown as { opacity: number; transparent?: boolean; uniforms?: { uOpacity: { value: number } } };
    if (mm.uniforms) {
      // shader material: proxy opacity onto the uniform
      const u = mm.uniforms.uOpacity;
      const proxy = { get opacity() { return u.value; }, set opacity(v: number) { u.value = v; } };
      return { m: proxy, o: u.value };
    }
    return { m: mm, o: mm.opacity };
  });
  for (const m of [barMat, (dash.children[0] as THREE_NS.Mesh).material as THREE_NS.Material, (dash.getObjectByName('screen') as THREE_NS.Mesh).material as THREE_NS.Material]) {
    m.transparent = true;
    fades.push({ m: m as unknown as { opacity: number }, o: 1 });
  }

  let tiltX = 0, tiltY = 0;

  return {
    group,
    update(s) {
      const { local, pointer, time, dt } = s;
      // enter: -0.35 … 0.2 (staggered), exit: collapse 0.78 … 1.0, final fade 1.0 … 1.25
      const enter = ramp(local, -0.4, 0.18);
      const collapse = ramp(local, 0.78, 1.0);
      const gone = ramp(local, 1.0, 1.25);
      const alive = enter * (1 - ramp(local, 0.9, 1.0));

      // pointer tilt / parallax (≤ ±0.15 rad)
      tiltY = damp(tiltY, pointer.x * 0.13, 6, dt);
      tiltX = damp(tiltX, -pointer.y * 0.08, 6, dt);
      rig.rotation.set(tiltX, tiltY, 0);
      // collapse: squash vertically and pull together towards the hairline
      const sq = 1 - collapse * 0.985;
      rig.scale.set(FIT * (1 - collapse * 0.35), FIT * sq, FIT * (1 - collapse * 0.9));
      rig.position.set(collapse * 0.4, collapse * 0.2 + (1 - enter) * -0.4, 0);
      rig.visible = alive > 0.002;
      grid.visible = collapse < 0.6; // keeps the draw calls ≤ 30 while the end hairline is on

      // back layer: number draws in, grid fades
      num.scale.setScalar(0.82 + enter * 0.18 + Math.sin(time * 0.3) * 0.004);
      num.position.x = 1.6 + (1 - enter) * 1.5 + pointer.x * -0.25;

      // dashboard flies in from depth with a turn
      const de = ramp(local, -0.35, 0.12);
      dash.position.set(dashBase.x + (1 - de) * 2.2, dashBase.y + (1 - de) * -0.6 + Math.sin(time * 0.6) * 0.03, dashBase.z - (1 - de) * 10);
      dash.rotation.y = -0.16 - (1 - de) * 0.55 + (0.5 - clamp01(local)) * 0.08;

      // pipeline headline card
      const he = ramp(local, -0.2, 0.22);
      head.position.set(headBase.x - (1 - he) * 1.8, headBase.y + Math.sin(time * 0.8 + 1) * 0.025, headBase.z - (1 - he) * 6);
      head.rotation.x = (1 - he) * 0.6;

      // kanban columns assemble one after another, then drift apart slightly in depth while scrolling
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        const e = ramp(local, -0.3 + c.delay, 0.2 + c.delay);
        const spread = (clamp01(local) - 0.5) * 0.35 * i;
        c.g.position.lerpVectors(c.from, c.base, e);
        c.g.position.z -= spread * 0.6;
        c.g.position.y += Math.sin(time * 0.7 + i * 0.9) * 0.02;
        c.g.rotation.x = (1 - e) * -0.9;
        c.g.rotation.z = (1 - e) * 0.4;
      }

      // bars rise with scroll
      for (let j = 0; j < barH.length; j++) {
        const g = ramp(local, -0.05 + barDelay[j], 0.55 + barDelay[j]);
        const h = Math.max(0.001, barH[j] * g);
        dummy.position.set(barPos[j][0], 0, barPos[j][1]);
        dummy.scale.set(1, h, 1);
        dummy.updateMatrix();
        bars.setMatrixAt(j, dummy.matrix);
      }
      bars.instanceMatrix.needsUpdate = true;

      // iridescent ring sweeps open (draw range = arc)
      const sweep = ramp(local, 0.0, 0.7);
      ringGeo.setDrawRange(0, Math.max(1, Math.round(sweep * tubular)) * indexPerSeg);
      ring.position.set(ringBase.x, ringBase.y + Math.sin(time * 0.9) * 0.04, ringBase.z - (1 - enter) * 4);
      ring.rotation.set(pointer.y * 0.12, -0.25 + pointer.x * 0.12, 0);
      iris.uniforms.uTime.value = time;

      // global fade for entry/exit
      const f = alive;
      for (let j = 0; j < fades.length; j++) fades[j].m.opacity = fades[j].o * f;

      // ending hairline + crosshair
      const lineIn = ramp(local, 0.8, 1.0);
      endLine.scale.set(0.01 + lineIn * 5.5, 1, 1);
      endMat.opacity = 0.85 * lineIn * (1 - gone);
      endMark.scale.setScalar(0.4 + lineIn * 0.6);
      endMark.rotation.z = (1 - lineIn) * Math.PI * 0.5;
      endMarkMat.opacity = 0.9 * ramp(local, 0.88, 1.0) * (1 - gone);
      endLine.visible = endMark.visible = lineIn > 0.001 && gone < 0.999;
    },
    dispose() {
      own.forEach((d) => d.dispose());
    },
  };
};

export default create;
