import { expect, it } from 'vitest';
import { InstancedMesh, Mesh, ShaderMaterial } from 'three';
import { tankExplosion } from '../src/render/TankExplosion';
import { prepareEffect } from '../mob-rush-fixed/assets/sound-effects.js';

it.each([false, true])('aligns the shock wave and flying debris with the main blast (ice = %s)', (ice) => {
  const fx = tankExplosion(ice);
  const peak = ice ? 0.27 : 0.54;
  const fragments = fx.root.children.find((obj) => obj instanceof InstancedMesh) as InstancedMesh;
  const layers = fx.root.children.filter(
    (obj) => obj instanceof Mesh && obj.material instanceof ShaderMaterial && obj.material.uniforms.strength,
  );
  expect(layers).toHaveLength(2);
  fx.update(peak - 0.01);
  expect(layers.filter((layer) => layer.visible)).toHaveLength(1);
  fx.update(peak + 0.25);
  expect(layers.every((layer) => layer.visible)).toBe(true);
  const count = fragments.count;
  expect(count).toBeGreaterThan(80);
  expect(fragments.instanceMatrix.array.every(Number.isFinite)).toBe(true);
  fx.update(peak + 0.25, true);
  expect(fragments.count).toBeLessThan(count);
  expect(layers.every((layer) => layer.visible)).toBe(false);
  fx.update(2.8);
  expect(fx.root.visible).toBe(false);
  fx.update(0);
  expect(fx.root.visible).toBe(true);
});

it.each(['blast', 'shatter'] as const)(
  'caches a stereo %s with a second impact and a fading tail',
  (name) => {
    const ctx = {
      sampleRate: 48000,
      createBuffer(channels: number, length: number, sampleRate: number) {
        const data = Array.from({ length: channels }, () => new Float32Array(length));
        return { sampleRate, getChannelData: (i: number) => data[i] };
      },
    } as unknown as AudioContext;
    const sound = prepareEffect(ctx, name)!;
    expect(prepareEffect(ctx, name)).toBe(sound);
    const left = sound.getChannelData(0),
      right = sound.getChannelData(1);
    expect(left.some((v, i) => v !== right[i])).toBe(true);
    expect(left.every((v) => Math.abs(v) < 1)).toBe(true);
    const rms = (start: number) => {
      const part = left.slice(start * sound.sampleRate, (start + 0.08) * sound.sampleRate);
      return Math.sqrt(part.reduce((sum, n) => sum + n * n, 0) / part.length);
    };
    expect(rms(name === 'blast' ? 0.54 : 0.27)).toBeGreaterThan(0.18);
    expect(rms(0)).toBeGreaterThan(rms(1.7) * 5);
  },
);
