import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const page = (name: string) => readFileSync(name, 'utf8');

it('deploys the original bridge defense from the game title', () => {
  const home = page('index.html');
  expect(home).toContain('id="btn-start"');
  expect(home).toContain('src="/src/main.ts"');
  expect(home).toContain('id="guide-dialog"');
});

it('continues from the bridge victory report to the desert stage', () => {
  const victory = page('index.html').split('id="screen-victory"')[1]?.split('id="screen-defeat"')[0];
  expect(victory).toContain('href="./stage-2.html?continue=1"');
  expect(victory).toContain('id="btn-retry-victory"');
  const stage = page('stage-2.html');
  expect(stage).toContain('id="deploy"');
  expect(stage).toContain('src="./mob-rush-fixed/assets/stage-2-fixed.js"');
  expect(stage).toContain('href="./"');
});

it('offers Frost Crown in stage selection and after the desert victory', () => {
  for (const name of ['index.html', 'stage-2.html'])
    expect(page(name)).toContain('href="./stage-3.html"');
  expect(page('src/campaign/campaign.css')).toContain("#panel[data-kind='won'] #next-frost");
  expect(page('stage-3.html')).toContain('src="/src/frost/main.ts"');
  expect(page('vite.config.ts')).toContain('stage-3.html');
});

it('links Stage 4 from the picker and the Frost Crown victory screen', () => {
  for (const name of ['index.html', 'stage-3.html'])
    expect(page(name)).toContain('href="./stage-4.html"');
  expect(page('src/frost/main.ts')).toContain("get('next-eclipse').hidden = !won || failed");
  expect(page('stage-4.html')).toContain('src="/src/eclipse/main.ts"');
  expect(page('stage-4.html')).toContain('src="./movies/eclipse.mp4"');
  expect(page('vite.config.ts')).toContain('stage-4.html');
});

it('links Stage 5 from the picker and Stage 4 victory, without a dodge tutorial', () => {
  for (const name of ['index.html', 'stage-4.html'])
    expect(page(name)).toContain('href="./stage-5.html"');
  expect(page('vite.config.ts')).toContain('stage-5.html');
  const final = page('stage-5.html');
  expect(final).toContain('id="cinema"');
  expect(final).not.toMatch(/id="hint"|class="moves"|<kbd>|スワイプ|金のレーン|chime/);
});
