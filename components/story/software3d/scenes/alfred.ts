// Scene 04 – Alfred AI Tool (phase 3, part p3-scene-b).
// "Map table": the village-map shot lies on a tilted table slab with a blueprint ruler frame (A–H / 1–5);
// instanced agent pins walk the village paths (5 working in the accent colour, 2 done in ink, as in the shot);
// the agent list (alt shot) stands upright behind the table; the phone in voice mode floats in front inside a
// voice waveform ring – the scene's single iridescent element. Giant outlined "04" and the grid sit far back.
// Animates only from FrameState (local / presence / pointer / time). No per-frame allocations.
import type * as T from 'three';
import type { SceneFactory } from '../types';
import {
  makeBlueprintGrid, makeCrosshair, makeDevice, makeHairlines, makeIridescentMaterial, makeMonoLabel,
  makeOutlinedText, clamp01, damp, ramp,
} from '../shared';

const FALLBACK_ACCENT = '#ff9f1c';
const MONO = '"JetBrains Mono", "SFMono-Regular", ui-monospace, Menlo, monospace';

/** Village landmarks in shot pixels (1600×1000), read off /story/projects/alfred.webp. */
const P = {
  fire: [667, 548], hall: [862, 410], hallPath: [770, 470], work: [990, 600], workPath: [820, 560],
  lab: [345, 470], labPath: [470, 515], lib: [560, 345], libPath: [610, 440], tower: [835, 250],
} as const;
/** Walk paths (ping-pong) for the 5 working agents, plus 2 resting "done" agents. */
const PATHS: (readonly [number, number])[][] = [
  [P.work, P.workPath, P.fire, P.hallPath, P.hall],
  [P.hall, P.hallPath, P.fire, P.labPath, P.lab],
  [P.work, P.workPath, P.fire, P.libPath, P.lib],
  [P.lab, P.labPath, P.fire, P.workPath, P.work],
  [P.hall, [850, 330], P.tower],
];
const RESTING: [number, number][] = [[640, 520], [700, 528]];

/** A transparent canvas plane drawn once (rulers, captions). Registers userData.dispose. */
function makeCanvasPlane(THREE: typeof T, w: number, h: number, ppu: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * ppu); canvas.height = Math.round(h * ppu);
  const g = canvas.getContext('2d')!;
  draw(g, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.userData.dispose = () => { texture.dispose(); material.dispose(); mesh.geometry.dispose(); };
  return mesh;
}

const create: SceneFactory = async (ctx) => {
  const { THREE, project, lowPower } = ctx;
  const accent = ctx.accent.r > 0.99 && ctx.accent.g > 0.99 && ctx.accent.b > 0.99 ? new THREE.Color(FALLBACK_ACCENT) : ctx.accent.clone();
  const accentCss = `#${accent.getHexString()}`;
  const own: { dispose: () => void }[] = [];

  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);

  const [mapTex, listTex, phoneTex] = await Promise.all([
    ctx.loadTexture(project.shot.src),
    ctx.loadTexture((project.alt ?? project.shot).src),
    ctx.loadTexture((project.phone ?? project.shot).src),
  ]);

  // ── Back layers ─────────────────────────────────────────────────────────────────────────────────
  const grid = makeBlueprintGrid({ width: 46, height: 28, cell: 0.5, opacity: 0.9 });
  grid.position.set(0, 0, -8);
  group.add(grid);
  const gridMat = grid.material as T.ShaderMaterial;
  const num = makeOutlinedText(project.index, { width: 12.5, stroke: 'rgba(233,235,238,.42)', lineWidth: 2.5, weight: 700 });
  num.position.set(-1.6, 0.6, -6.4);
  rig.add(num);
  const numMat = num.material as T.MeshBasicMaterial;

  // ── Agent list (upright, behind the table) ──────────────────────────────────────────────────────
  const list = makeDevice('browser', listTex, { width: 4.7, aspect: (project.alt?.width ?? 1600) / (project.alt?.height ?? 1000), lowPower });
  const listHolder = new THREE.Group();
  listHolder.add(list);
  const listLabel = makeMonoLabel('fig. 04.2 — agents & projects', { height: 0.17 });
  listLabel.position.set(-2.35 + (listLabel.geometry as T.PlaneGeometry).parameters.width / 2, 1.75, 0);
  listHolder.add(listLabel);
  rig.add(listHolder);
  const LIST_POS = [1.0, 1.2, -3.4] as const;

  // ── Map table ───────────────────────────────────────────────────────────────────────────────────
  const MW = 6.0, MH = MW * (project.shot.height / project.shot.width);
  const table = new THREE.Group();
  rig.add(table);
  const TABLE_POS = [-0.35, -1.5, -0.3] as const;
  const slabGeo = new THREE.BoxGeometry(MW + 0.22, MH + 0.22, 0.16);
  const slabMat = new THREE.MeshStandardMaterial({ color: '#16181d', metalness: 0.4, roughness: 0.5 });
  const slab = new THREE.Mesh(slabGeo, slabMat);
  slab.position.z = -0.085;
  table.add(slab);
  own.push(slabGeo, slabMat);
  const mapGeo = new THREE.PlaneGeometry(MW, MH);
  const mapMat = new THREE.MeshBasicMaterial({ map: mapTex, toneMapped: false });
  const map = new THREE.Mesh(mapGeo, mapMat);
  map.position.z = 0.001;
  table.add(map);
  own.push(mapGeo, mapMat);

  // Ruler frame around the table: letters/numbers, ticks, corner marks, caption (one draw call).
  const FW = MW + 1.4, FH = MH + 1.4;
  const frame = makeCanvasPlane(THREE, FW, FH, lowPower ? 110 : 150, (g, W, H) => {
    const s = W / FW; const mx = (FW - MW) / 2 * s, my = (FH - MH) / 2 * s;
    g.strokeStyle = 'rgba(233,235,238,.55)'; g.fillStyle = '#e9ebee'; g.lineWidth = 1.5;
    g.strokeRect(mx - 0.32 * s, my - 0.32 * s, W - 2 * mx + 0.64 * s, H - 2 * my + 0.64 * s);
    g.font = `500 ${Math.round(0.15 * s)}px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const cols = 'ABCDEFGH', rows = 5;
    for (let i = 0; i <= cols.length; i++) {
      const x = mx + (i / cols.length) * (W - 2 * mx);
      g.beginPath(); g.moveTo(x, my - 0.32 * s); g.lineTo(x, my - 0.2 * s); g.stroke();
      g.beginPath(); g.moveTo(x, H - my + 0.32 * s); g.lineTo(x, H - my + 0.2 * s); g.stroke();
      if (i < cols.length) g.fillText(cols[i], x + (W - 2 * mx) / cols.length / 2, my - 0.48 * s);
    }
    for (let j = 0; j <= rows; j++) {
      const y = my + (j / rows) * (H - 2 * my);
      g.beginPath(); g.moveTo(mx - 0.32 * s, y); g.lineTo(mx - 0.2 * s, y); g.stroke();
      g.beginPath(); g.moveTo(W - mx + 0.32 * s, y); g.lineTo(W - mx + 0.2 * s, y); g.stroke();
      if (j < rows) g.fillText(String(j + 1), mx - 0.5 * s, y + (H - 2 * my) / rows / 2);
    }
    g.textAlign = 'left';
    g.font = `500 ${Math.round(0.12 * s)}px ${MONO}`;
    g.fillText('fig. 04 — village map · isometric 3D', mx - 0.32 * s, H - my + 0.52 * s);
    g.textAlign = 'right';
    g.fillText('agents grouped by project', W - mx + 0.32 * s, H - my + 0.52 * s);
  });
  frame.position.z = 0.002;
  table.add(frame);
  const frameMat = frame.material as T.MeshBasicMaterial;

  // ── Agent pins (instanced) + pulse rings (instanced) ────────────────────────────────────────────
  const AGENTS = PATHS.length + RESTING.length;
  const pinProfile: T.Vector2[] = [];
  const PROF = lowPower ? 7 : 12;
  for (let i = 0; i <= PROF; i++) {           // teardrop: pointed tip at y=0, round head near the top
    const a = i / PROF;
    pinProfile.push(new THREE.Vector2(Math.max(0.0001, 0.09 * Math.sin(Math.PI * a ** 1.8)), 0.36 * a));
  }
  const pinGeo = new THREE.LatheGeometry(pinProfile, lowPower ? 8 : 14);
  pinGeo.rotateX(Math.PI / 2); // axis +y → +z (map normal)
  const pinMat = new THREE.MeshStandardMaterial({ metalness: 0.1, roughness: 0.45 });
  const pins = new THREE.InstancedMesh(pinGeo, pinMat, AGENTS);
  pins.frustumCulled = false;
  const ink = new THREE.Color('#e9ebee');
  for (let i = 0; i < AGENTS; i++) pins.setColorAt(i, i < PATHS.length ? accent : ink);
  table.add(pins);
  own.push(pinGeo, pinMat);
  const pulseGeo = new THREE.RingGeometry(0.09, 0.12, lowPower ? 16 : 28);
  const pulseMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
  const pulses = new THREE.InstancedMesh(pulseGeo, pulseMat, PATHS.length);
  pulses.frustumCulled = false;
  table.add(pulses);
  own.push(pulseGeo, pulseMat);

  // Paths → flat arrays of map-local coordinates with cumulative lengths.
  const toLocal = (px: number, py: number, out: number[]) => { out.push((px / 1600 - 0.5) * MW, (0.5 - py / 1000) * MH); };
  const paths = PATHS.map((pts) => {
    const xy: number[] = []; pts.forEach(([x, y]) => toLocal(x, y, xy));
    const cum = [0];
    for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(xy[k * 2] - xy[k * 2 - 2], xy[k * 2 + 1] - xy[k * 2 - 1]));
    return { xy: Float32Array.from(xy), cum: Float32Array.from(cum), len: cum[cum.length - 1] };
  });
  const rest: number[] = []; RESTING.forEach(([x, y]) => toLocal(x, y, rest));
  const dummy = new THREE.Object3D();
  const pathPoint = (pi: number, u: number) => { // u in 0..1, writes dummy.position.x/y
    const { xy, cum, len } = paths[pi];
    const d = u * len; let k = 1;
    while (k < cum.length - 1 && cum[k] < d) k++;
    const f = (d - cum[k - 1]) / Math.max(1e-6, cum[k] - cum[k - 1]);
    dummy.position.x = xy[k * 2 - 2] + (xy[k * 2] - xy[k * 2 - 2]) * f;
    dummy.position.y = xy[k * 2 - 1] + (xy[k * 2 + 1] - xy[k * 2 - 1]) * f;
  };

  // ── Phone in voice mode + waveform ring ─────────────────────────────────────────────────────────
  const PHW = 0.98;
  const phone = makeDevice('phone', phoneTex, { width: PHW, aspect: (project.phone?.width ?? 780) / (project.phone?.height ?? 1688), lowPower });
  const voice = new THREE.Group();
  voice.add(phone);
  rig.add(voice);
  const VOICE_POS = [-2.55, 0.3, 1.4] as const;
  const BARS = lowPower ? 48 : 96;
  const R0 = 1.34, BW = 0.016;
  const wavePos = new Float32Array(BARS * 4 * 3);
  const waveUv = new Float32Array(BARS * 4 * 2);
  const waveNrm = new Float32Array(BARS * 4 * 3);
  const waveIdx: number[] = [];
  const dirs = new Float32Array(BARS * 2);
  for (let i = 0; i < BARS; i++) {
    const a = (i / BARS) * Math.PI * 2 + Math.PI / 2;
    dirs[i * 2] = Math.cos(a); dirs[i * 2 + 1] = Math.sin(a);
    for (let k = 0; k < 4; k++) { waveNrm[(i * 4 + k) * 3 + 2] = 1; waveUv[(i * 4 + k) * 2] = i / BARS; waveUv[(i * 4 + k) * 2 + 1] = k < 2 ? 0 : 1; }
    const v = i * 4; waveIdx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
  }
  const waveGeo = new THREE.BufferGeometry();
  const wavePosAttr = new THREE.BufferAttribute(wavePos, 3);
  wavePosAttr.setUsage(THREE.DynamicDrawUsage);
  waveGeo.setAttribute('position', wavePosAttr);
  waveGeo.setAttribute('uv', new THREE.BufferAttribute(waveUv, 2));
  waveGeo.setAttribute('normal', new THREE.BufferAttribute(waveNrm, 3));
  waveGeo.setIndex(waveIdx);
  const waveMat = makeIridescentMaterial({ scale: 1.0, angle: 0.0 });
  const wave = new THREE.Mesh(waveGeo, waveMat);
  wave.frustumCulled = false;
  wave.position.z = -0.25;
  voice.add(wave);
  own.push(waveGeo, waveMat);
  const guideSegs: number[][] = [];
  const GS = 120;
  for (let i = 0; i < GS; i += 2) {           // dashed guide circle just inside the bars
    const a0 = (i / GS) * Math.PI * 2, a1 = ((i + 1) / GS) * Math.PI * 2;
    guideSegs.push([Math.cos(a0) * (R0 - 0.1), Math.sin(a0) * (R0 - 0.1), -0.25, Math.cos(a1) * (R0 - 0.1), Math.sin(a1) * (R0 - 0.1), -0.25]);
  }
  const guide = makeHairlines(guideSegs, '#e9ebee', 0.45);
  voice.add(guide);
  const guideMat = guide.material as T.LineBasicMaterial;
  const voiceLabel = makeMonoLabel('fig. 04.3 — voice · DE / EN', { height: 0.15 });
  voiceLabel.position.set(0, R0 + 0.55, -0.25);
  voice.add(voiceLabel);

  // ── Marks, labels ───────────────────────────────────────────────────────────────────────────────
  const title = makeMonoLabel(`— ${project.index} / ${project.name}`, { height: 0.24 });
  title.position.set(-3.9 + (title.geometry as T.PlaneGeometry).parameters.width / 2, 3.0, 0.2);
  rig.add(title);
  const status = makeMonoLabel('● 24/7 · background agents', { height: 0.17, color: '#e9ebee' });
  status.position.set(3.3 - (status.geometry as T.PlaneGeometry).parameters.width / 2, 3.0, 0.2);
  rig.add(status);
  const guides = makeHairlines([[-3.9, 2.75, 0.2, 3.3, 2.75, 0.2], [-3.9, 2.75, 0.2, -3.9, 2.45, 0.2], [3.3, 2.75, 0.2, 3.3, 2.45, 0.2]], '#e9ebee', 0.35);
  rig.add(guides);
  const guidesMat = guides.material as T.LineBasicMaterial;
  const accentBar = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.05), new THREE.MeshBasicMaterial({ color: accentCss, transparent: true, toneMapped: false }));
  accentBar.position.set(-3.9 + 0.45, 2.75, 0.21);
  rig.add(accentBar);
  own.push(accentBar.geometry, accentBar.material as T.Material);
  const markA = makeCrosshair(0.5, '#e9ebee', 0.6); markA.position.set(4.0, 1.9, -2.2); rig.add(markA);
  const markB = makeCrosshair(0.34, '#e9ebee', 0.5); markB.position.set(-4.6, -2.7, -1.6); rig.add(markB);
  const fadeMats: (T.Material & { opacity: number })[] = [
    title.material as T.MeshBasicMaterial, status.material as T.MeshBasicMaterial, listLabel.material as T.MeshBasicMaterial,
    voiceLabel.material as T.MeshBasicMaterial, markA.material as T.LineBasicMaterial, markB.material as T.LineBasicMaterial,
    accentBar.material as T.MeshBasicMaterial,
  ];
  const fadeBase = fadeMats.map((m) => m.opacity);

  // ── Frame ───────────────────────────────────────────────────────────────────────────────────────
  let tiltX = 0, tiltY = 0;
  return {
    group,
    update(s) {
      const p = s.presence, t = s.time;
      // Fully gone: skip every draw call of this scene.
      rig.visible = grid.visible = p > 0.001;
      if (!rig.visible) return;
      const enter = ramp(p, 0.02, 0.9);
      const l = clamp01(s.local);
      // Leaving: table sinks, list lifts away, phone slides out – the camera path to the next scene stays clear.
      const leave = ramp(s.local, 0.75, 1.3);
      tiltY = damp(tiltY, s.pointer.x * 0.12, 6, s.dt);
      tiltX = damp(tiltX, -s.pointer.y * 0.07, 6, s.dt);
      rig.rotation.y = tiltY + (0.5 - l) * 0.1;
      rig.rotation.x = tiltX;

      gridMat.uniforms.uOpacity.value = 0.9 * enter;
      numMat.opacity = ramp(p, 0.15, 0.85);
      num.scale.setScalar(0.86 + 0.14 * ramp(p, 0, 1));
      num.position.x = -1.6 + (0.5 - s.local) * 0.9;

      // Table unfolds from flat (edge-on) to a tilted map table, and turns slowly with scroll.
      const tt = ramp(p, 0.0, 0.85);
      table.position.set(TABLE_POS[0], TABLE_POS[1] - (1 - tt) * 2.2 - leave * 3.2, TABLE_POS[2] - (1 - tt) * 2);
      table.rotation.set(-1.02 - (1 - tt) * 0.5 - leave * 0.45, 0, 0.07 - l * 0.14);
      table.rotation.y = (0.5 - l) * 0.12;
      frameMat.opacity = ramp(p, 0.35, 1);

      // Agents: working pins walk their paths (ping-pong); done pins rest by the campfire.
      const drop = ramp(p, 0.3, 1);
      for (let i = 0; i < AGENTS; i++) {
        const di = ramp(drop, i * 0.06, 0.5 + i * 0.06);
        if (i < PATHS.length) {
          const ph = (t * 0.045 * (1 + i * 0.13) + l * 0.6 + i * 0.21) % 2;
          const u = ph < 1 ? ph : 2 - ph;
          pathPoint(i, u * u * (3 - 2 * u));
        } else {
          dummy.position.x = rest[(i - PATHS.length) * 2];
          dummy.position.y = rest[(i - PATHS.length) * 2 + 1];
        }
        const hop = i < PATHS.length ? Math.abs(Math.sin(t * 6 + i)) * 0.03 : 0;
        dummy.position.z = (1 - di) * 2.5 + hop;
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(Math.max(0.001, di));
        dummy.updateMatrix();
        pins.setMatrixAt(i, dummy.matrix);
        if (i < PATHS.length) {
          const pulse = (t * 0.7 + i * 0.37) % 1;
          dummy.position.z = 0.004;
          dummy.scale.setScalar(Math.max(0.001, di * (0.6 + pulse * 2.2)));
          dummy.updateMatrix();
          pulses.setMatrixAt(i, dummy.matrix);
        }
      }
      pins.instanceMatrix.needsUpdate = true;
      pulses.instanceMatrix.needsUpdate = true;
      pulseMat.opacity = 0.7 * drop;

      // Agent list rises from behind.
      const lt = ramp(p, 0.15, 0.95);
      listHolder.position.set(LIST_POS[0] + (0.5 - l) * 0.35 + leave * 3, LIST_POS[1] - (1 - lt) * 3.5 + leave * 4.5, LIST_POS[2] - (1 - lt) * 3);
      listHolder.rotation.set(-(1 - lt) * 0.35, -0.16 + s.pointer.x * 0.04, 0);

      // Phone flies in from the left; the waveform ring "speaks" in bursts.
      const vt = ramp(p, 0.1, 0.9);
      voice.position.set(VOICE_POS[0] - (1 - vt) * 3.5 - leave * 3.5, VOICE_POS[1] + Math.sin(t * 0.9) * 0.05, VOICE_POS[2] - (1 - vt) * 1.5);
      voice.rotation.set(-0.04 + s.pointer.y * 0.04, 0.32 - (1 - vt) * 0.9, -0.03);
      const energy = (0.45 + 0.55 * Math.max(0, Math.sin(t * 1.3) * Math.sin(t * 0.47 + 1.1) + 0.35)) * vt;
      for (let i = 0; i < BARS; i++) {
        const n = 0.5 + 0.5 * Math.sin(i * 0.9 + t * 7.3) * Math.sin(i * 0.37 - t * 3.1) + 0.25 * Math.sin(i * 2.3 + t * 11.0);
        const len = 0.04 + 0.3 * energy * Math.max(0, n);
        const dx = dirs[i * 2], dy = dirs[i * 2 + 1];
        const px = -dy * BW, py = dx * BW;
        const r1 = R0 + len;
        const o = i * 12;
        wavePos[o] = dx * R0 + px; wavePos[o + 1] = dy * R0 + py;
        wavePos[o + 3] = dx * R0 - px; wavePos[o + 4] = dy * R0 - py;
        wavePos[o + 6] = dx * r1 + px; wavePos[o + 7] = dy * r1 + py;
        wavePos[o + 9] = dx * r1 - px; wavePos[o + 10] = dy * r1 - py;
      }
      wavePosAttr.needsUpdate = true;
      waveMat.uniforms.uTime.value = t;
      waveMat.uniforms.uOpacity.value = vt;
      wave.rotation.z = t * 0.05;
      guideMat.opacity = 0.45 * vt;

      guidesMat.opacity = 0.35 * enter;
      for (let i = 0; i < fadeMats.length; i++) fadeMats[i].opacity = fadeBase[i] * ramp(p, 0.3, 1);
    },
    dispose() {
      own.forEach((d) => d.dispose());
      pins.dispose(); pulses.dispose();
    },
  };
};

export default create;
