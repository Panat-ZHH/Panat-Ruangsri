// Scene registry (orchestrator-owned). Each scene file is code-split and loaded only with WebGL.
import type { SceneFactory } from '../types';

export const sceneFactories: Record<string, () => Promise<SceneFactory>> = {
  wendapply: () => import('./wendapply').then((m) => m.default),
  'panat-website': () => import('./panat-website').then((m) => m.default),
  'grenadier-trainer': () => import('./grenadier-trainer').then((m) => m.default),
  alfred: () => import('./alfred').then((m) => m.default),
  'wendico-buchhaltung': () => import('./wendico-buchhaltung').then((m) => m.default),
};
