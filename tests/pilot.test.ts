import { afterEach, expect, it, vi } from 'vitest';
import { pilot, savePilot, selectedPilot } from '../src/render/Pilot';

afterEach(() => vi.unstubAllGlobals());

it('remembers the selected pilot and uses the same armor for the viewer and vehicle', () => {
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
    // Hands move to the controls while the helmet retains its materials.
    function helmet(model: typeof rider, offset: number) {
      const { position, color } = model.geometry.attributes;
      const colors = [];
      for (let i = 0; i < position.count; i++) {
        if (position.getY(i) + offset > 2.11) colors.push(color.getX(i), color.getY(i), color.getZ(i));
      }
      return colors;
    }
    const preview = helmet(full, 0);
    expect(preview.length).toBeGreaterThan(0);
    expect(helmet(rider, 1.16)).toEqual(preview);
    expect(rider.geometry.attributes.position.array.every(Number.isFinite)).toBe(true);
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
