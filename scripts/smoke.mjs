import { spawn } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import puppeteer from '/workspace/mf/tools/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';

const BASE = 'http://127.0.0.1:8080';
const server = spawn('node', ['serve.ts'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'pipe' });
await delay(700);

const results = [];
const check = (name, ok, detail = '') => {
  results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) process.exitCode = 1;
};

let browser;
try {
  browser = await puppeteer.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));

  const routes = [
    ['/', 'Estonia in figures'],
    ['/population', 'Population'],
    ['/economy', 'Output, prices and structure'],
    ['/labour', 'Labour force and employment'],
    ['/society', 'Inequality, care, schooling and the network'],
    ['/environment', 'Emissions, energy, forests and research'],
    ['/compare', 'Estonia against its neighbours'],
    ['/indicators', 'All indicators'],
    ['/sources', 'Where every figure comes from'],
    ['/indicator/SP.POP.TOTL', 'Population'],
    ['/indicator/SI.POV.GINI', 'Income inequality (Gini)'],
    ['/nope', 'Page not found'],
  ];
  for (const [route, heading] of routes) {
    errors.length = 0;
    await page.setViewport({ width: 1280, height: 1000 });
    await page.goto(`${BASE}/#${route}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('#app h1')?.textContent.trim(), { timeout: 8000 }).catch(async () => {
      await page.evaluate((next) => { location.hash = next; }, route);
      await page.waitForFunction(() => document.querySelector('#app h1')?.textContent.trim(), { timeout: 8000 });
    });
    const h1 = await page.$eval('#app h1', (node) => node.textContent.trim());
    const svgs = await page.$$eval('#app svg', (nodes) => nodes.length);
    const tables = await page.$$eval('#app table', (nodes) => nodes.length);
    check(`route ${route || '/'}`, h1 === heading && errors.length === 0, `h1="${h1}", svg=${svgs}, table=${tables}, errors=${errors.join(' | ')}`);
  }

  await page.goto(`${BASE}/#/`, { waitUntil: 'networkidle0' });
  const chart = await page.$('[data-chart-card]');
  await chart.$eval('[data-range="10"]', (node) => node.click());
  await delay(100);
  const activeRange = await page.$eval('[data-chart-card] [data-range].active', (node) => node.dataset.range);
  check('range chip switches chart', activeRange === '10', `active=${activeRange}`);
  await page.$eval('[data-chart-card] [data-table-toggle]', (node) => node.click());
  await delay(100);
  const tableVisible = await page.$eval('[data-chart-card] [data-readings]', (node) => !node.classList.contains('hidden') && node.querySelectorAll('tr').length > 10);
  check('show-as-table toggle', tableVisible);

  await page.goto(`${BASE}/#/indicators`, { waitUntil: 'networkidle0' });
  await page.type('#catalogue-search', 'unemployment');
  await delay(100);
  const countSearch = await page.$eval('#catalogue-count', (node) => node.textContent);
  await page.$eval('#catalogue-topic', (node) => { node.value = 'labour'; node.dispatchEvent(new Event('change')); });
  await delay(100);
  const countTopic = await page.$eval('#catalogue-count', (node) => node.textContent);
  const rows = await page.$$eval('#catalogue-table tbody tr', (nodes) => nodes.length);
  check('catalogue search and filter', /of 56/.test(countSearch) && /of 56/.test(countTopic) && rows >= 1, `${countSearch} then ${countTopic}, rows=${rows}`);

  await page.goto(`${BASE}/#/compare`, { waitUntil: 'networkidle0' });
  await page.select('#compare-picker', 'SL.UEM.TOTL.ZS');
  await delay(150);
  const compareLines = await page.$$eval('#compare-chart svg path.line', (nodes) => nodes.length);
  const compareRows = await page.$$eval('#compare-table tbody tr', (nodes) => nodes.length);
  const gapRows = await page.$$eval('#compare-gap-table tbody tr', (nodes) => nodes.length);
  await page.$eval('[data-compare-range="10"]', (node) => node.click());
  await delay(100);
  check('compare picker and tables', compareLines >= 5 && compareRows >= 5 && gapRows === 10, `lines=${compareLines}, rows=${compareRows}, gaps=${gapRows}`);

  await page.goto(`${BASE}/#/indicator/NY.GDP.MKTP.KD.ZG`, { waitUntil: 'networkidle0' });
  const stats = await page.$$eval('.stat', (nodes) => nodes.length);
  const detailRows = await page.$$eval('#app table tbody tr', (nodes) => nodes.length);
  const csvButton = await page.$('[data-csv]');
  check('detail page', stats >= 3 && detailRows === 15 && Boolean(csvButton), `stats=${stats}, rows=${detailRows}`);

  await page.setViewport({ width: 390, height: 844 });
  await page.goto(`${BASE}/#/`, { waitUntil: 'networkidle0' });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const tileColumns = await page.$eval('.tiles', (node) => getComputedStyle(node).gridTemplateColumns.split(' ').length);
  check('phone layout', overflow <= 1 && tileColumns === 2, `overflow=${overflow}px, tile columns=${tileColumns}`);

  const finalErrors = errors.join(' | ');
  check('no console or page errors across routes', errors.length === 0, finalErrors);
} catch (error) {
  check('smoke run completed', false, String(error));
} finally {
  if (browser) await browser.close();
  server.kill();
}

console.log(results.join('\n'));
console.log(`${results.filter((line) => line.startsWith('PASS')).length}/${results.length} checks passed`);
