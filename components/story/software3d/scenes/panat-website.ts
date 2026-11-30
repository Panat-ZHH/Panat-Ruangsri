// Scene 02 – Panat's Website: "the site, inside the site" (phase 3, part p3-scene-a).
// Composition (order 1 → text column on the RIGHT, hero leans into the free space on the left):
//   z −8   blueprint grid (lab paper)
//   z −6.5 giant outlined "02", wiped in, may extend behind the text column
//   z −3   curved LED wall of screen tiles (one merged mesh) that together show the hero screenshot;
//          tiles flip on one by one, ripple idly and flip away on exit
//   z  0.6 the "PR" mark from the quote section, extruded: ink-white edges drawn on with setDrawRange,
//          a faint glass fill, and an iridescent P stem (the ONE iridescent element) growing from the bottom
//   z  2   phone with the mobile hero in front
// plus guides (quote__guide echo), ruler, crosshairs, mono labels, and an accent "you are here" mark.
import * as THREE from 'three';
import type { SceneFactory } from '../types';
import {
  makeDevice, makeOutlinedText, makeBlueprintGrid, makeCrosshair, makeHairlines, makeMonoLabel,
  makeIridescentMaterial, ramp, clamp01,
} from '../shared';

const FALLBACK_ACCENT = '#5a46ff'; // the violet of the hero LED wall

const easeOut = (t: number) => 1 - (1 - t) * (1 - t) * (1 - t);

/** Replace the material of a makeOutlinedText plane with a left→right wipe (keeps the canvas texture). */
function wipeMaterial(mesh: THREE.Mesh, ink: THREE.Color) {
  const src = mesh.material as THREE.MeshBasicMaterial;
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { map: { value: src.map }, uReveal: { value: 0 }, uOpacity: { value: 1 }, uInk: { value: ink } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `uniform sampler2D map; uniform float uReveal; uniform float uOpacity; uniform vec3 uInk; varying vec2 vUv;
      void main(){ vec4 c = texture2D(map, vUv);
        float m = 1.0 - smoothstep(uReveal - 0.015, uReveal, vUv.x);
        float scan = (1.0 - smoothstep(0.0, 0.004, abs(vUv.x - uReveal))) * step(0.001, uReveal) * step(uReveal, 0.999) * 0.55;
        gl_FragColor = vec4(mix(c.rgb, uInk, scan), max(c.a * m, scan) * uOpacity);
        #include <colorspace_fragment>
      }`,
  });
  mesh.material = mat;
  return mat;
}

// The P and R of the quote-section mark (same path data as components/quote-section.tsx, y up).
function letterShapes() {
  const p = new THREE.Shape();
  p.moveTo(-1.92, -1.2); p.lineTo(-1.37, -1.2); p.lineTo(-1.37, -0.2); p.lineTo(-1.07, -0.2);
  p.bezierCurveTo(-0.3, -0.2, -0.3, 1.2, -1.07, 1.2); p.lineTo(-1.92, 1.2); p.closePath();
  const ph = new THREE.Path();
  ph.moveTo(-1.37, 0.25); ph.lineTo(-1.37, 0.75); ph.lineTo(-1.08, 0.75);
  ph.bezierCurveTo(-0.69, 0.75, -0.69, 0.25, -1.08, 0.25); ph.closePath();
  p.holes.push(ph);
  const r = new THREE.Shape();
  r.moveTo(-0.08, -1.2); r.lineTo(0.37, -1.2); r.lineTo(0.37, -0.22); r.lineTo(0.54, -0.22);
  r.lineTo(1.14, -1.2); r.lineTo(1.7, -1.2); r.lineTo(1.04, -0.08);
  r.bezierCurveTo(1.54, 0.22, 1.52, 1.2, 0.8, 1.2); r.lineTo(-0.08, 1.2); r.closePath();
  const rh = new THREE.Path();
  rh.moveTo(0.46, 0.25); rh.lineTo(0.46, 0.75); rh.lineTo(0.76, 0.75);
  rh.bezierCurveTo(1.15, 0.75, 1.15, 0.25, 0.76, 0.25); rh.closePath();
  r.holes.push(rh);
  return [p, r];
}

/** Curved LED wall: cols × rows flat tiles on a concave cylinder, merged into ONE mesh. */
function makeLedWall(tex: THREE.Texture, opts: { width: number; height: number; cols: number; rows: number; radius: number; gap: number }) {
  const { width: W, height: H, cols: C, rows: R, radius: Rad, gap } = opts;
  const n = C * R;
  const pos = new Float32Array(n * 4 * 3), uv = new Float32Array(n * 4 * 2), loc = new Float32Array(n * 4 * 2);
  const center = new Float32Array(n * 4 * 3), seed = new Float32Array(n * 4 * 2);
  const index: number[] = [];
  const arc = W / Rad;
  const tw = W / C - gap, th = H / R - gap;
  let t = 0;
  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      const theta = ((c + 0.5) / C - 0.5) * arc;
      const cx = Rad * Math.sin(theta), cy = ((r + 0.5) / R - 0.5) * H, cz = Rad - Rad * Math.cos(theta);
      const tx = Math.cos(theta), tz = Math.sin(theta);
      const uc = (c + 0.5) / C, vc = (r + 0.5) / R;
      const hu = tw / 2 / W, hv = th / 2 / H;
      // a pseudo-random but stable stagger: distance from the wall centre + a hash
      const hash = (Math.sin((c + 1) * 12.9898 + (r + 1) * 78.233) * 43758.5453) % 1;
      const d = Math.min(1, Math.hypot((c + 0.5) / C - 0.5, ((r + 0.5) / R - 0.5) * 0.7) * 1.4 + Math.abs(hash) * 0.25);
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let k = 0; k < 4; k++) {
        const [a, b] = corners[k];
        const v = t * 4 + k;
        pos[v * 3] = cx + a * (tw / 2) * tx; pos[v * 3 + 1] = cy + b * (th / 2); pos[v * 3 + 2] = cz + a * (tw / 2) * tz;
        uv[v * 2] = uc + a * hu; uv[v * 2 + 1] = vc + b * hv;
        loc[v * 2] = (a + 1) / 2; loc[v * 2 + 1] = (b + 1) / 2;
        center[v * 3] = cx; center[v * 3 + 1] = cy; center[v * 3 + 2] = cz;
        seed[v * 2] = d; seed[v * 2 + 1] = Math.abs(hash);
      }
      const o = t * 4;
      index.push(o, o + 1, o + 2, o, o + 2, o + 3);
      t++;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('aLocal', new THREE.BufferAttribute(loc, 2));
  geo.setAttribute('aCenter', new THREE.BufferAttribute(center, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 2));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      map: { value: tex }, uIn: { value: 0 }, uOut: { value: 0 }, uTime: { value: 0 }, uR: { value: Rad },
      uInk: { value: new THREE.Color('#e9ebee') },
    },
    vertexShader: /* glsl */ `attribute vec2 aLocal; attribute vec3 aCenter; attribute vec2 aSeed;
      uniform float uIn; uniform float uOut; uniform float uTime; uniform float uR;
      varying vec2 vUv; varying vec2 vLocal; varying float vK; varying float vFlash;
      void main(){
        float d = aSeed.x;
        float tin = clamp((uIn - d * 0.55) / 0.45, 0.0, 1.0);
        float tout = clamp((uOut - d * 0.45) / 0.55, 0.0, 1.0);
        tin = tin * tin * (3.0 - 2.0 * tin); tout = tout * tout * (3.0 - 2.0 * tout);
        float k = tin * (1.0 - tout);
        vec3 n = normalize(vec3(-aCenter.x, 0.0, uR - aCenter.z));
        vec3 off = position - aCenter;
        float phi = (1.0 - k) * 1.5708 * (aSeed.y > 0.5 ? 1.0 : -1.0);
        float cp = cos(phi), sp = sin(phi);
        off = vec3(off.x * cp + off.z * sp, off.y, -off.x * sp + off.z * cp);
        vec3 p = aCenter + off;
        p += n * ((1.0 - tin) * 3.0 + sin(uTime * 1.1 + aSeed.y * 6.2831) * 0.035 * k);
        // exit: the wall opens from the centre, tiles slide outwards so the camera can fly through
        vec2 dir = aCenter.xy / max(length(aCenter.xy), 0.6);
        p.xy += dir * tout * 7.0; p.z -= tout * 1.5;
        vUv = uv; vLocal = aLocal; vK = k;
        vFlash = smoothstep(0.55, 0.85, tin) * (1.0 - smoothstep(0.85, 1.0, tin));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `uniform sampler2D map; uniform float uTime; uniform vec3 uInk;
      varying vec2 vUv; varying vec2 vLocal; varying float vK; varying float vFlash;
      void main(){
        if (vK < 0.002) discard;
        vec3 col = texture2D(map, vUv).rgb * 0.8;
        // a soft scan bar sweeping down the wall
        float sweep = fract(uTime * 0.12);
        col += 0.07 * exp(-pow((vUv.y - (1.0 - sweep)) * 22.0, 2.0));
        // power-on: ink → image, with a short white flash
        col = mix(uInk, col, smoothstep(0.55, 0.95, vK));
        col = mix(col, vec3(1.0), vFlash * 0.35);
        // thin bezel inside each tile
        vec2 e = min(vLocal, 1.0 - vLocal);
        float bez = 1.0 - smoothstep(0.0, 0.018, min(e.x * 1.6, e.y));
        col = mix(col, uInk, bez * 0.85);
        gl_FragColor = vec4(col, smoothstep(0.0, 0.2, vK));
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.dispose = () => { geo.dispose(); mat.dispose(); };
  return { mesh, mat };
}

const create: SceneFactory = async (ctx) => {
  const { project, lowPower } = ctx;
  const accent = ctx.accent.r > 0.98 && ctx.accent.g > 0.98 && ctx.accent.b > 0.98 ? new THREE.Color(FALLBACK_ACCENT) : ctx.accent.clone();
  const accentHex = `#${accent.getHexString()}`;
  // Mirror toward the free side: order 1,3 → text right, hero left (−x).
  const sx = ctx.order % 2 === 0 ? 1 : -1;
  const own: { dispose: () => void }[] = [];

  const [shotTex, phoneTex] = await Promise.all([
    ctx.loadTexture(project.shot.src),
    project.phone ? ctx.loadTexture(project.phone.src) : Promise.resolve(null),
  ]);

  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);

  // ── back layers ────────────────────────────────────────────────────────────
  const grid = makeBlueprintGrid({ width: 34, height: 20, cell: 0.5 });
  grid.position.set(sx * 0.5, 0, -8);
  group.add(grid);
  const gridMat = grid.material as THREE.ShaderMaterial;

  const num = makeOutlinedText(project.index, { width: 10, stroke: 'rgba(233,235,238,.5)', lineWidth: 2.5, weight: 500 });
  num.position.set(-sx * 3.4, 0.9, -6.5);
  const numMat = wipeMaterial(num, new THREE.Color('#e9ebee'));
  own.push(numMat);
  rig.add(num);

  // ── LED wall ───────────────────────────────────────────────────────────────
  const WALL_W = 8.8, WALL_H = WALL_W / (project.shot.width / project.shot.height);
  const wall = makeLedWall(shotTex, { width: WALL_W, height: WALL_H, cols: lowPower ? 5 : 7, rows: lowPower ? 3 : 4, radius: 8, gap: 0.07 });
  const wallHome = { x: sx * 0.45, y: 0.15, z: -3.2 };
  wall.mesh.position.set(wallHome.x, wallHome.y, wallHome.z);
  rig.add(wall.mesh);

  // ── PR mark ────────────────────────────────────────────────────────────────
  const DEPTH = 0.38;
  const letters = new THREE.Group();
  const prGeo = new THREE.ExtrudeGeometry(letterShapes(), { depth: DEPTH, bevelEnabled: false, curveSegments: lowPower ? 6 : 12 });
  prGeo.translate(0.11, 0, -DEPTH / 2); // centre the mark (−1.92…1.7 → symmetric)
  const edgeGeo = new THREE.EdgesGeometry(prGeo, 20);
  const edgeCount = edgeGeo.getAttribute('position').count;
  const glassMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.26, depthWrite: false });
  const edgeMat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false });
  own.push(prGeo, edgeGeo, glassMat, edgeMat);
  const glass = new THREE.Mesh(prGeo, glassMat);
  const edges = new THREE.LineSegments(edgeGeo, edgeMat);
  edges.renderOrder = 3;
  letters.add(glass, edges);
  // iridescent P stem (x −1.92…−1.37, full height), grows from the bottom like .quote__bar
  const stemGeo = new THREE.BoxGeometry(0.55, 2.4, DEPTH + 0.02);
  stemGeo.translate(0, 1.2, 0); // pivot at the bottom
  const stemMat = makeIridescentMaterial({ opacity: 1, scale: 1.4, angle: 1.2 });
  own.push(stemGeo, stemMat);
  const stem = new THREE.Mesh(stemGeo, stemMat);
  stem.position.set(-1.645 + 0.11, -1.2, 0);
  stem.renderOrder = 2;
  letters.add(stem);
  const LETTER_S = 1.3;
  const lettersHome = { x: sx * 0.55, y: 0.2, z: 0.7 };
  letters.scale.setScalar(LETTER_S);
  rig.add(letters);

  // ── phone ──────────────────────────────────────────────────────────────────
  let phone: THREE.Group | null = null;
  const phoneHome = { x: sx * 3.55, y: -1.25, z: 2.0 };
  if (phoneTex && project.phone) {
    phone = makeDevice('phone', phoneTex, { width: 1.15, aspect: project.phone.width / project.phone.height, lowPower });
    rig.add(phone);
  }

  // ── hairlines: quote guides + ruler (one draw call, drawn on) ─────────────
  const segs: number[][] = [];
  const gx = (x: number) => lettersHome.x + (x + 0.11) * LETTER_S;
  const gy = (y: number) => lettersHome.y + y * LETTER_S;
  const L = sx > 0 ? -3.6 : -5.6, Rr = sx > 0 ? 5.6 : 3.6;
  for (const y of [-1.2, 1.2, -0.2]) segs.push([L, gy(y), lettersHome.z, Rr, gy(y), lettersHome.z]);
  for (const x of [-1.92, -1.37, -0.08, 0.37, 1.7]) segs.push([gx(x), -3.7, lettersHome.z, gx(x), 3.7, lettersHome.z]);
  const ry = -3.35;
  segs.push([L, ry, 0, Rr, ry, 0]);
  for (let i = 0; i <= 44; i++) { const x = L + (i / 44) * (Rr - L); segs.push([x, ry, 0, x, i % 4 === 0 ? ry - 0.2 : ry - 0.09, 0]); }
  // leader to the phone label
  segs.push([phoneHome.x, phoneHome.y - 1.35, phoneHome.z, phoneHome.x - sx * 0.7, -2.95, phoneHome.z]);
  const lines = makeHairlines(segs, '#e9ebee', 0.22);
  const lineCount = lines.geometry.getAttribute('position').count;
  const linesMat = lines.material as THREE.LineBasicMaterial;
  rig.add(lines);

  // ── crosshairs ─────────────────────────────────────────────────────────────
  const crossA = makeCrosshair(0.6, '#e9ebee', 0.65); crossA.position.set(gx(-1.92), gy(1.2), lettersHome.z + 0.01);
  const crossB = makeCrosshair(0.6, '#e9ebee', 0.65); crossB.position.set(gx(1.7), gy(-1.2), lettersHome.z + 0.01);
  // accent "you are here" mark on one tile of the wall (this very site, on its own wall)
  const here = makeCrosshair(0.5, accentHex, 1);
  const hereHome = { x: wallHome.x - sx * 2.55, y: wallHome.y + 1.55, z: wallHome.z + 0.95 };
  [crossA, crossB, here].forEach((c) => rig.add(c));

  // ── mono labels ────────────────────────────────────────────────────────────
  type Label = { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; delay: number };
  const labels: Label[] = [];
  const addLabel = (text: string, x: number, y: number, z: number, h: number, delay: number, opts: { color?: string; background?: string } = {}, anchor: 'left' | 'right' = 'left') => {
    const mesh = makeMonoLabel(text, { height: h, ...opts });
    const w = (mesh.geometry as THREE.PlaneGeometry).parameters.width;
    mesh.position.set(anchor === 'left' ? x + w / 2 : x - w / 2, y, z);
    rig.add(mesh);
    labels.push({ mesh, mat: mesh.material as THREE.MeshBasicMaterial, delay });
    return mesh;
  };
  const wallL = wallHome.x - WALL_W / 2, wallTop = wallHome.y + WALL_H / 2;
  addLabel(`— ${project.index} / ${project.name}`, wallL, wallTop + 0.42, wallHome.z + 0.9, 0.3, 0, { color: '#07080b', background: '#e9ebee' });
  addLabel('fig. 02 — hero · ruangsri.ch/panat', gx(-1.92), ry - 0.42, 0, 0.17, 0.05);
  addLabel('P / R — extruded mark', gx(1.7) + 0.15, gy(-1.2) - 0.28, lettersHome.z, 0.17, 0.1, { color: '#07080b', background: '#e9ebee' });
  addLabel('fig. 02b — mobile', phoneHome.x - sx * 0.75, -3.0, phoneHome.z, 0.15, 0.14, {}, sx > 0 ? 'left' : 'right');
  const hereLabel = addLabel('you are here', hereHome.x + 0.32, hereHome.y, hereHome.z, 0.17, 0.2, { color: '#ffffff', background: accentHex });
  const hereLabelDx = hereLabel.position.x - hereHome.x;

  // ── animation ──────────────────────────────────────────────────────────────
  return {
    group,
    update(s) {
      const { local, time, pointer } = s;
      rig.rotation.y = pointer.x * 0.12 + (0.5 - clamp01(local)) * 0.1 * sx;
      rig.rotation.x = -pointer.y * 0.07;
      rig.scale.setScalar(s.aspect < 1.25 ? 0.82 : 1);
      const vis = s.presence;
      gridMat.uniforms.uOpacity.value = 0.35 + 0.65 * vis;

      numMat.uniforms.uReveal.value = 1.04 * ramp(local, -0.3, 0.35);
      numMat.uniforms.uOpacity.value = 1 - ramp(local, 0.68, 0.98);

      // wall: tiles flip on from the centre outwards, flip away on exit
      wall.mat.uniforms.uIn.value = ramp(local, -0.35, 0.3);
      wall.mat.uniforms.uOut.value = ramp(local, 0.68, 1.04);
      wall.mat.uniforms.uTime.value = time;
      wall.mesh.position.set(wallHome.x + pointer.x * -0.15, wallHome.y + pointer.y * -0.1 + (0.5 - clamp01(local)) * -0.4, wallHome.z);

      // letters: swing in from depth, edges draw on, stem grows; on exit they lift and turn away
      const kin = easeOut(ramp(local, -0.25, 0.3));
      const kout = ramp(local, 0.68, 1.02);
      letters.scale.setScalar(LETTER_S * (1 - 0.4 * kout));
      letters.position.set(
        lettersHome.x + pointer.x * 0.12 - kout * sx * 5.5,
        lettersHome.y + pointer.y * 0.08 + Math.sin(time * 0.6) * 0.04 + kout * 4.5 + (0.5 - clamp01(local)) * 0.3,
        lettersHome.z - (1 - kin) * 9 - kout * 1.5,
      );
      letters.rotation.set((1 - kin) * -0.35 + kout * -0.6, (1 - kin) * sx * 1.1 + pointer.x * 0.08 + kout * sx * -0.8, 0);
      const kd = ramp(local, -0.2, 0.42) * (1 - ramp(local, 0.7, 1.0));
      edges.geometry.setDrawRange(0, Math.floor((edgeCount * kd) / 2) * 2);
      glassMat.opacity = 0.26 * ramp(local, 0.0, 0.4) * (1 - kout);
      const ks = ramp(local, 0.05, 0.5) * (1 - ramp(local, 0.72, 1.05));
      stem.scale.set(1, Math.max(0.001, ks), 1);
      stem.visible = ks > 0.001;
      stemMat.uniforms.uTime.value = time;

      if (phone) {
        const pin = easeOut(ramp(local, -0.15, 0.4)), pout = ramp(local, 0.72, 1.1);
        phone.position.set(
          phoneHome.x + pointer.x * 0.25 + pout * sx * 6,
          phoneHome.y + pointer.y * 0.12 + Math.sin(time * 0.8 + 1.7) * 0.05 - (1 - pin) * 3.5 - pout * 1.5,
          phoneHome.z - (1 - pin) * 6,
        );
        phone.rotation.set(-0.06 + (1 - pin) * 0.6, sx * 0.34 + (1 - pin) * sx * 0.8 + pout * sx * 0.6, sx * -0.04 + (1 - pin) * 0.2);
        phone.scale.setScalar(0.8 + 0.2 * pin);
      }

      const kl = ramp(local, -0.2, 0.45) * (1 - ramp(local, 0.72, 1.1));
      lines.geometry.setDrawRange(0, Math.floor((lineCount * kl) / 2) * 2);
      linesMat.opacity = 0.22 * vis;
      crossA.rotation.z = (1 - kl) * Math.PI; crossA.scale.setScalar(Math.max(0.001, kl));
      crossB.rotation.z = (1 - kl) * -Math.PI; crossB.scale.setScalar(Math.max(0.001, kl));

      // the accent mark appears once the wall is lit, and pulses gently
      const kh = ramp(local, 0.2, 0.45) * (1 - ramp(local, 0.68, 0.95));
      here.position.set(hereHome.x + pointer.x * -0.15, hereHome.y + pointer.y * -0.1 + (0.5 - clamp01(local)) * -0.4, hereHome.z);
      here.scale.setScalar(Math.max(0.001, kh * (1 + Math.sin(time * 2.4) * 0.08)));
      here.rotation.z = (1 - kh) * Math.PI * 0.5;
      hereLabel.position.set(here.position.x + hereLabelDx, here.position.y, hereHome.z);

      for (let i = 0; i < labels.length; i++) {
        const l = labels[i];
        const k = l.mesh === hereLabel ? kh : ramp(local, -0.15 + l.delay, 0.3 + l.delay) * (1 - ramp(local, 0.7, 1.05));
        l.mat.opacity = k;
        l.mesh.scale.y = 0.4 + 0.6 * k;
      }
    },
    dispose() {
      own.forEach((d) => d.dispose());
    },
  };
};

export default create;
