import { afterEach, expect, it, vi } from 'vitest';
import { pilot, savePilot, selectedPilot } from '../src/render/Pilot';

afterEach(() => vi.unstubAllGlobals());

it('remembers the selected pilot and uses the same face and hair for the viewer and vehicle', () => {
  const values = new Map<string, string>();
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => values.get(key),
      setItem: (key: string, value: string) => values.set(key, value),
    },
  });
  expect(selectedPilot()).toBe('mica');
  for (const kind of ['rook', 'mica'] as const) {
    savePilot(kind);
    expect(selectedPilot()).toBe(kind);
    const full = pilot(kind);
    const rider = pilot(selectedPilot(), true);
    expect(rider.name).toBe(kind);
    expect(rider.rotation.y).toBe(Math.PI);
    // Hands move to the controls while the face and hair stay the same.
    function head(model: typeof rider, offset: number) {
      const { position, color } = model.geometry.attributes;
      const vertices = [];
      for (let i = 0; i < position.count; i++) {
        const y = position.getY(i) + offset;
        if (y > 2.11)
          vertices.push(
            position.getX(i),
            Math.fround(y - 1.16),
            position.getZ(i),
            color.getX(i),
            color.getY(i),
            color.getZ(i),
          );
      }
      return vertices;
    }
    const preview = head(full, 0);
    expect(preview.length).toBeGreaterThan(0);
    expect(head(rider, 1.16)).toEqual(preview);
    for (const mesh of [full, rider]) {
      // Both views use a single mesh with material properties per vertex.
      const { surface, position } = mesh.geometry.attributes;
      expect(surface?.count).toBe(position.count);
      expect(surface.itemSize).toBe(4);
      const types = new Set<number>();
      let hairRoot = false,
        hairTip = false;
      for (let i = 0; i < surface.count; i++) {
        types.add(Math.floor(surface.getZ(i)));
        if (surface.getZ(i) === 3) {
          hairRoot ||= surface.getX(i) === 0;
          hairTip ||= surface.getX(i) === 1;
        }
      }
      // The painted gradient and highlight travel along each curved lock.
      expect(hairRoot && hairTip).toBe(true);
      for (const type of [0, 1, 2, 3]) expect(types.has(type)).toBe(true);
      for (const attribute of Object.values(mesh.geometry.attributes))
        expect(attribute.array.every(Number.isFinite)).toBe(true);
    }
    // The coat tails tuck behind the seat instead of hanging through the rover.
    rider.geometry.computeBoundingBox();
    expect(rider.geometry.boundingBox!.min.y).toBeGreaterThan(-0.16);
    full.geometry.computeBoundingBox();
    expect(full.geometry.boundingBox!.min.y + full.position.y).toBeCloseTo(0);
  }
});

it('uses Mica if the saved value is unknown or storage is unavailable', () => {
  vi.stubGlobal('window', { localStorage: { getItem: () => 'unknown' } });
  expect(selectedPilot()).toBe('mica');
  vi.stubGlobal('window', {
    get localStorage() {
      throw new Error('disabled');
    },
  });
  expect(() => savePilot('rook')).not.toThrow();
  expect(selectedPilot()).toBe('mica');
});

it.each(['mica', 'rook'] as const)('shows %s’s face and hair from the front and back', (kind) => {
  const { position, color } = pilot(kind).geometry.attributes;
  const skin = [],
    locks = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    const r = color.getX(i),
      g = color.getY(i),
      b = color.getZ(i);
    if (y > 2.06 && y < 2.33 && z > 0.14 && r > 0.4 && g > 0.25 * r && g < 0.7 * r && b > 0.1 * r && b < g)
      skin.push(x);
    if (
      y > 2.2 &&
      z < -0.14 &&
      (kind === 'mica' ? g > 0.08 && g > 2 * r && b > 2 * r : r > 0.15 && r > 4 * g)
    )
      locks.push(x);
  }
  expect(Math.max(...skin) - Math.min(...skin)).toBeGreaterThan(0.22);
  expect(Math.max(...locks) - Math.min(...locks)).toBeGreaterThan(0.31);
});
