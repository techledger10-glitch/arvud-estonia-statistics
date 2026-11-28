import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import puppeteer from '/workspace/mf/tools/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';

const shots = JSON.parse(readFileSync(new URL('../shots.json', import.meta.url), 'utf8'));
const server = spawn('node', ['serve.ts'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'pipe' });
await delay(800);
const browser = await puppeteer.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
try {
  const page = await browser.newPage();
  page.on('pageerror', (error) => { throw error; });
  for (const shot of shots) {
    await page.setViewport({ width: shot.viewport.width, height: shot.viewport.height, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:8080/${shot.path}`, { waitUntil: 'networkidle0' });
    await page.waitForFunction(() => document.querySelector('#app h1')?.textContent.trim());
    await delay(250);
    await page.screenshot({ path: new URL(`../screenshots/${shot.file}`, import.meta.url).pathname, type: 'jpeg', quality: 82 });
    console.log(`shot ${shot.file} ${shot.path} ${shot.viewport.width}x${shot.viewport.height}`);
  }
} finally {
  await browser.close();
  server.kill();
}
