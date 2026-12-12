import * as T from 'three';
import { it, expect } from 'vitest';
import { fighter, heroZ } from '../src/eclipse/Squad';
import { EclipseBattle, rollTicks } from '../src/eclipse/Battle';

it.each(['mica', 'rook'] as const)('tucks %s into a complete roll in each direction', (kind) => {
  const { group, animate } = fighter(kind, 0, new T.Texture());
  const game = new EclipseBattle();
  for (const direction of ['front', 'back'] as const) {
    for (let age = 0; age <= rollTicks; age++) {
      game.roll = { direction, age };
      animate(game, 0, 1, false);
      group.updateMatrixWorld(true);
      const box = new T.Box3();
      const vertex = new T.Vector3();
      group.children[0].traverse((part) => {
        if (!(part instanceof T.Mesh)) return;
        const pos = part.geometry.attributes.position;
        for (let j = 0; j < pos.count; j++)
          box.expandByPoint(vertex.fromBufferAttribute(pos, j).applyMatrix4(part.matrixWorld));
      });
      expect(box.min.y).toBeGreaterThan(-0.04);
      expect(box.min.y).toBeLessThan(0.06);
      if (age === 0 || age === rollTicks) expect(box.max.y).toBeGreaterThan(2.7);
      if (age === 14) expect(box.max.y).toBeLessThan(2);
      if (age === 18)
        expect((group.position.z - heroZ(0)) * (direction === 'front' ? -1 : 1)).toBeGreaterThan(1);
    }
    expect(group.position.z).toBeCloseTo(heroZ(0));
  }
});
