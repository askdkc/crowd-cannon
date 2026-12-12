// Run from the project root with Node, FFmpeg (x264 + AAC), Python 3 and NumPy.
import { Buffer } from 'node:buffer';
import process from 'node:process';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';

const score = execFileSync('python3', ['tools/eclipse-score.py'], { maxBuffer: 3e6 });
const fps = 24,
  width = 1280,
  height = 720;
// Frame count, opening/closing focal lengths and framing, in source coordinates.
const cuts = [
  ['selene', 48, [2.2, 0.49, 0.4], [1.66, 0.514, 0.305]],
  ['selene', 48, [1.15, 0.504, 0.49], [1, 0.5, 0.5]],
  ['vanguard', 48, [1.03, 0.494, 0.49], [1.25, 0.516, 0.403]],
  ['vanguard', 24, [2, 0.69, 0.334], [2.38, 0.679, 0.323]],
  ['vanguard', 24, [2.04, 0.37, 0.35], [2.52, 0.365, 0.342]],
  ['contact', 48, [1.46, 0.535, 0.35], [1, 0.5, 0.5]],
  ['contact', 48, [1.015, 0.5, 0.5], [1.24, 0.521, 0.405]],
];
const args = ['-hide_banner', '-loglevel', 'error', '-y'];
const filters = [];
for (const [i, [name, n, from, to]] of cuts.entries()) {
  args.push('-i', 'art-source/eclipse/' + name + '.webp');
  const v = from.map((x, j) => '(' + x + '+(' + (to[j] - x) + ')*on/' + (n - 1) + ')');
  filters.push(
    '[' +
      i +
      ':v]scale=5016:2822,format=yuv444p,zoompan=z=' +
      v[0] +
      ':x=iw*(' +
      v[1] +
      '-0.5/zoom):y=ih*(' +
      v[2] +
      '-0.5/zoom):d=' +
      n +
      ':s=1280x720:fps=24,setsar=1[c' +
      i +
      ']',
  );
}
filters.push(
  cuts.map((_, i) => '[c' + i + ']').join('') + 'concat=n=' + cuts.length + ':v=1:a=0,format=gbrp[film]',
);
filters.push('[' + cuts.length + ':v]format=gbrp[light]');
filters.push(
  '[film][light]blend=all_mode=screen:shortest=1,fade=in:d=0.55,fade=out:st=11.52:d=0.48,format=yuv420p[out]',
);
args.push(
  '-f',
  'rawvideo',
  '-pix_fmt',
  'rgb24',
  '-s',
  '1280x720',
  '-r',
  '24',
  '-i',
  'pipe:0',
  '-f',
  's16le',
  '-ar',
  '44100',
  '-ac',
  '2',
  '-i',
  'pipe:3',
  '-filter_complex',
  filters.join(';'),
  '-map',
  '[out]',
  '-map',
  cuts.length + 1 + ':a',
  '-c:v',
  'libx264',
  '-crf',
  '19',
  '-preset',
  'medium',
  '-c:a',
  'aac',
  '-b:a',
  '192k',
  '-movflags',
  '+faststart',
  'public/movies/eclipse.mp4',
);
const encoder = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'inherit', 'pipe'] });
const done = once(encoder, 'exit');
encoder.stdio[3].end(score);
const frame = Buffer.alloc(width * height * 3);
function flare(x, y, radius, power, rgb) {
  const r = Math.ceil(radius);
  for (let j = Math.max(0, Math.floor(y - r)); j < Math.min(height, y + r); j++)
    for (let i = Math.max(0, Math.floor(x - r)); i < Math.min(width, x + r); i++) {
      const d = ((i - x) ** 2 + (j - y) ** 2) / (radius * radius);
      if (d >= 1) continue;
      const a = (1 - d) ** 4 * power;
      let p = 3 * (i + j * width);
      for (const c of rgb) {
        frame[p] = Math.min(255, frame[p] + a * c);
        p++;
      }
    }
}
const fire = [255, 124, 45],
  ice = [91, 240, 255];
let index = 0;
for (const [name, n, start, end] of cuts) {
  for (let k = 0; k < n; k++, index++) {
    const t = index / fps;
    const flash =
      (t >= 8 ? 0.67 * Math.exp(-12 * (t - 8)) : 0) + (t >= 10 ? 0.24 * Math.exp(-13 * (t - 10)) : 0);
    frame.fill(Math.round(255 * flash));
    const [z, x, y] = start.map((v, i) => v + ((end[i] - v) * k) / (n - 1));
    function light(u, v, r, a, c) {
      flare(((u - x) * z + 0.5) * width, ((v - y) * z + 0.5) * height, r * z, a, c);
    }
    if (name === 'selene') {
      light(0.161, 0.238, 147, 0.47 + 0.21 * Math.sin(t * 6), fire);
      light(0.912, 0.574, 137, 0.47 + 0.23 * Math.cos(t * 5), ice);
      light(0.515, 0.115, 55, 0.31 + 0.24 * Math.sin(t * 4), fire);
    }
    if (name === 'contact') {
      const pulse = (t - 8) * 3.2;
      for (const [u, v, c, offset] of [
        [0.38, 0.427, ice, 0],
        [0.735, 0.477, fire, 0.5],
      ]) {
        const d = (pulse + offset) % 1;
        light(u, v, 112, 1.1 * (1 - d) ** 3, c);
        light(u + (0.531 - u) * d, v + (0.34 - v) * d, 28, 0.85, c);
      }
      light(0.532, 0.34, 148, 0.35 + 0.31 * Math.cos(pulse * 12.56), fire);
      for (let i = 0; i < 95; i++) {
        const a = i * 5.42,
          d = (t * 1.7 + i * 0.274) % 1;
        light(
          0.532 + 0.22 * d * Math.cos(a),
          0.34 + 0.32 * d * Math.sin(a) + 0.085 * d * d,
          2 + (i % 4),
          1.7 * (1 - d),
          fire,
        );
      }
    }
    for (let i = 1; i <= 135; i++) {
      const u = (i * 391.33 + t * (25 + (i % 38)) + Math.sin(t + i) * 24) % width;
      const v = (i * 251.4 + 2000 - t * (49 + (i % 85))) % height;
      flare(u, v, 1.65 + (i % 5), 0.67 + 0.45 * Math.sin(i + t * 3), fire);
    }
    if (!encoder.stdin.write(Buffer.from(frame))) await once(encoder.stdin, 'drain');
  }
}
encoder.stdin.end();
const [code] = await done;
if (code) process.exit(code);
