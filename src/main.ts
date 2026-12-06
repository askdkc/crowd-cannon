import { boot } from './app/GameApp';

const host = document.getElementById('canvas-host');
if (!host) throw new Error('canvas-host missing');
boot(host);