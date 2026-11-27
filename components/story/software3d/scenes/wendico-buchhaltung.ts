// Scene for "wendico-buchhaltung" (phase 3). STUB by the orchestrator – the scene helper replaces it with the real composition.
import type { SceneFactory } from '../types';
import { makeDevice, makeOutlinedText, makeBlueprintGrid, makeCrosshair } from '../shared';

const create: SceneFactory = async (ctx) => {
  const { THREE, project } = ctx;
  const group = new THREE.Group();
  const grid = makeBlueprintGrid({ width: 30, height: 18 });
  grid.position.z = -6; group.add(grid);
  const num = makeOutlinedText(project.index, { width: 12 });
  num.position.set(-2, 0, -4); group.add(num);
  const tex = await ctx.loadTexture(project.shot.src);
  const device = makeDevice('browser', tex, { width: 8, aspect: project.shot.width / project.shot.height, lowPower: ctx.lowPower });
  group.add(device);
  const mark = makeCrosshair(0.6); mark.position.set(5, 3, 0); group.add(mark);
  return {
    group,
    update(state) {
      device.rotation.y = state.pointer.x * 0.15 + (0.5 - state.local) * 0.4;
      device.rotation.x = -state.pointer.y * 0.1;
    },
    dispose() {},
  };
};
export default create;
