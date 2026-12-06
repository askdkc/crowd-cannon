// Canvas-drawn text labels with black outline (wall HP, elite HP bars,
// upgrade panels, floating pickup popups). Updated only on change.
import * as THREE from 'three';

export function makeLabelTexture(
  text: string,
  opts: { color?: string; outline?: string; width?: number; height?: number; font?: number } = {},
): THREE.CanvasTexture {
  const width = opts.width ?? 256;
  const height = opts.height ?? 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  drawLabel(ctx, width, height, text, opts);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function drawLabel(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string,
  opts: { color?: string; outline?: string; font?: number } = {},
): void {
  ctx.clearRect(0, 0, width, height);
  const font = opts.font ?? Math.floor(height * 0.62);
  ctx.font = `800 ${font}px "Arial Rounded MT Bold", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(4, font * 0.16);
  ctx.strokeStyle = opts.outline ?? '#14161a';
  ctx.fillStyle = opts.color ?? '#ffffff';
  ctx.strokeText(text, width / 2, height / 2);
  ctx.fillText(text, width / 2, height / 2);
}

export function updateLabelTexture(
  tex: THREE.CanvasTexture,
  text: string,
  opts: { color?: string; outline?: string; font?: number } = {},
): void {
  const image = tex.image as HTMLCanvasElement;
  drawLabel(image.getContext('2d') as CanvasRenderingContext2D, image.width, image.height, text, opts);
  tex.needsUpdate = true;
}