// Contract between the Software Projects 3D engine and the five project scenes (phase 3).
// Owned by the orchestrator. Do NOT change signatures; add optional fields only after asking.
import type * as THREE from 'three';
import type { StoryProject } from '@/data/story-projects';

/** Everything a scene gets when it is created. */
export type SceneContext = {
  THREE: typeof THREE;
  project: StoryProject;
  /** 0-based position in the chapter (0 = WendApply … 4 = Wendico Buchhaltung). */
  order: number;
  /** Per-project accent colour (from project.accent, fallback white). */
  accent: THREE.Color;
  /** Cached, sRGB, mip-mapped texture loader. Resolves when loaded; never throws (returns a 1×1 grey on error). */
  loadTexture: (src: string) => Promise<THREE.Texture>;
  /** true on weaker GPUs / small screens that still get WebGL: use fewer segments, no extra passes. */
  lowPower: boolean;
  renderer: THREE.WebGLRenderer;
};

/** Per-frame input. Scenes must only animate from these values (no own scroll/pointer listeners). */
export type FrameState = {
  /** Seconds since start, and delta (clamped to ≤ 0.05). */
  time: number;
  dt: number;
  /**
   * Local scroll progress of THIS project: 0 when its segment starts, 1 when it ends.
   * < 0 while the previous project is active, > 1 after. Visible range roughly −0.35 … 1.35.
   */
  local: number;
  /** 0 → 1 → 0 bell over the segment (1 in the middle third). Use for fades / reveals. */
  presence: number;
  /** Smoothed pointer in −1…1 (x right, y up). 0,0 on touch devices. */
  pointer: { x: number; y: number };
  /** Viewport aspect (width / height) – adapt layout for portrait. */
  aspect: number;
};

export type ProjectScene = {
  /** Root group. Built in local space around (0,0,0), ~ 16 units wide × 9 high when viewed by the default rig. */
  group: THREE.Group;
  /** Called every frame while presence > 0 or |local - 0.5| < 1. */
  update: (state: FrameState) => void;
  /** Free geometries, materials and textures you created (textures from loadTexture are freed by the engine). */
  dispose: () => void;
};

export type SceneFactory = (ctx: SceneContext) => ProjectScene | Promise<ProjectScene>;

/**
 * World layout (engine): scene i is placed at SCENE_ORIGIN(i). The camera rig flies from scene to scene
 * (fly-through along −z with a lateral swing), looking at each origin from DEFAULT_CAMERA_OFFSET.
 * Scenes should keep their hero content inside a 16×9 box at z∈[−6, 3] so the rig frames it.
 */
export const SCENE_SPACING = 34;
export const SCENE_ORIGIN = (i: number): [number, number, number] => [i % 2 === 0 ? -2.5 : 2.5, 0, -i * SCENE_SPACING];
export const DEFAULT_CAMERA_OFFSET: [number, number, number] = [0, 0.4, 13];
