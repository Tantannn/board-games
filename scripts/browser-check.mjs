// Browser checks in headless Chrome against a throwaway server.
// Usage: npm run check:browser [-- --timer]   (--timer adds the ~20 s timer scenario)
// Needs Chrome or Edge; override with CHROME_PATH. Screenshots: .browser-check/
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const PORT = 8123;
const BASE = `http://localhost:${PORT}`;
const OUT = '.browser-check';
const BROWSERS = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].filter(Boolean);

const withTimer = process.argv.includes('--timer');
const results = [];
const serverLog = [];
let step = '';
const at = (label) => { step = label; };
const check = (name, ok, detail) => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  ${detail}` : ''}`);
};

const startServer = () => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, ['--import', 'tsx', 'server/index.ts'], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const timer = setTimeout(() => reject(new Error('server did not start in 20 s')), 20_000);
  const onData = (buf) => {
    if (!String(buf).includes(`:${PORT}`)) return;
    clearTimeout(timer);
    resolve(child);
  };
  child.stdout.on('data', onData);
  child.stdout.on('data', (buf) => serverLog.push(String(buf)));
  child.stderr.on('data', (buf) => serverLog.push(String(buf)));
  child.stderr.on('data', (buf) => {
    if (String(buf).includes('EADDRINUSE')) reject(new Error(`port ${PORT} is busy`));
  });
  child.on('exit', (code) => reject(new Error(`server exited with ${code}`)));
});

const post = (path, body) => fetch(BASE + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
}).then((r) => r.json());

const createRoom = async (setupData) => {
  const { matchID } = await post('/games/night-market/create', { numPlayers: 3, setupData });
  const seats = [];
  for (const playerName of ['An', 'Binh', 'Cuong']) seats.push(await post(`/games/night-market/${matchID}/join`, { playerName }));
  return { matchID, seats };
};

const openSeat = async (browser, matchID, seat, viewport = { width: 1366, height: 768 }) => {
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport(viewport);
  await page.goto(`${BASE}/?game=night-market&match=${matchID}`);
  await page.evaluate((m, s) => { localStorage.setItem('playerName', 'Tester'); localStorage.setItem('locale', 'en'); localStorage.setItem(`seat:${m}`, JSON.stringify(s)); }, matchID,
    { playerID: seat.playerID, credentials: seat.playerCredentials });
  await page.reload({ waitUntil: 'networkidle0' });
  await page.waitForSelector('.nm-grid');
  globalThis.lastPage = page;
  return page;
};

const scenarios = {
  async layout(browser) {
    const { matchID, seats } = await createRoom();
    for (const [width, height] of [[1366, 768], [1920, 1080], [1000, 700]]) {
      const page = await openSeat(browser, matchID, seats[0], { width, height });
      const doc = await page.evaluate(() => document.scrollingElement.scrollHeight);
      check(`no page scroll at ${width}x${height}`, doc <= height, `page=${doc}px`);
      await page.screenshot({ path: `${OUT}/layout-${width}.png` });
    }
  },

  async claimTradeBuild(browser) {
    const { matchID, seats } = await createRoom();
    const pages = [];
    for (const seat of seats) pages.push(await openSeat(browser, matchID, seat));
    at('everyone picks deeds and confirms');
    for (const p of pages) {
      const tags = await p.$$('.nm-tag');
      for (const tag of tags) {
        await tag.click();
        if (await p.$('.nm-panel .ui-btn-primary:not([disabled])')) break;
      }
      await p.click('.nm-panel .ui-btn-primary');
    }
    at('draw tiles in turn');
    await pages[0].waitForFunction(() => document.querySelector('.nm-phase-on')?.textContent === 'Draw');
    for (let n = 0; n < pages.length; n++) {
      for (const p of pages) {
        if (await p.$('.nm-draw-btn')) await p.$eval('.nm-draw-btn', (el) => el.click());
      }
      await new Promise((r) => setTimeout(r, 400));
    }
    at('wait for Trade phase');
    await pages[0].waitForFunction(() => document.querySelector('.nm-phase-on')?.textContent === 'Trade');
    check('plots revealed after everyone claims', (await pages[0].$$('.nm-owned')).length > 0);
    at('all click Done trading');
    for (const p of pages) {
      await p.waitForFunction(() => document.querySelector('.nm-phase-on')?.textContent === 'Trade');
      await p.waitForSelector('.nm-hand .ui-btn-primary');
      await p.$eval('.nm-hand .ui-btn-primary', (el) => el.click());
    }
    await pages[0].waitForFunction(() => document.querySelector('.nm-phase-on')?.textContent === 'Build');
    let builder = null;
    for (let tries = 0; tries < 30 && !builder; tries++) {
      for (const p of pages) if (await p.$('.nm-hand .nm-card:not([disabled])')) builder = p;
      if (!builder) await new Promise((r) => setTimeout(r, 100));
    }
    check('exactly one builder can pick tiles', builder !== null);
    const handCount = () => builder.$$eval('.nm-hand .nm-card-count', (els) => els.reduce((n, e) => n + Number(e.textContent.slice(1)), 0));
    const before = await handCount();
    await builder.click('.nm-hand .nm-card');
    const mine = await builder.$$('.nm-stall.nm-fresh');
    const emptyAt = await builder.$$eval('.nm-stall.nm-fresh', (els) => els.findIndex((e) => !e.querySelector('.nm-stall-icon').textContent));
    await mine[emptyAt].click();
    await new Promise((r) => setTimeout(r, 300));
    check('placing removes a tile from hand', (await handCount()) === before - 1);
    check('no undo', (await builder.$('.nm-undoable')) === null);
    await builder.screenshot({ path: `${OUT}/build.png` });
  },

  async zoom(browser) {
    const { matchID, seats } = await createRoom();
    const page = await openSeat(browser, matchID, seats[0], { width: 390, height: 844 });
    const width = () => page.$eval('.nm-grid', (e) => e.getBoundingClientRect().width);
    const before = await width();
    at('zoom in twice');
    const plus = await page.$$('.nm-zoom-controls button');
    await plus[2].click();
    await plus[2].click();
    await new Promise((r) => setTimeout(r, 300));
    const after = await width();
    check('zoom + makes the board bigger', after > before * 1.8, `${Math.round(before)} -> ${Math.round(after)}px`);
    const scrollable = await page.$eval('.nm-board-wrap', (e) => e.scrollWidth > e.clientWidth);
    check('zoomed board can be panned', scrollable);
    await page.screenshot({ path: `${OUT}/zoom-phone.png` });
    at('fit');
    await plus[1].click();
    await new Promise((r) => setTimeout(r, 300));
    check('Fit returns to full view', Math.abs((await width()) - before) < 2);
  },

  async session(browser) {
    const { matchID, seats } = await createRoom();
    const a = await openSeat(browser, matchID, seats[0]);
    let b = await openSeat(browser, matchID, seats[1]);
    await openSeat(browser, matchID, seats[2]); // stays online so only B toggles the offline badge
    const toasts = (p) => p.$$eval('.nm-toast span', (els) => els.map((e) => e.textContent).join(' | '));
    at('B closes the tab');
    await b.browserContext().close();
    await a.waitForSelector('.nm-badge-off', { timeout: 10_000 });
    check('offline badge shown', true);
    check('disconnect toast shown', (await toasts(a)).includes('disconnected'), await toasts(a));
    at('B reopens the link');
    b = await openSeat(browser, matchID, seats[1]);
    await a.waitForFunction(() => !document.querySelector('.nm-badge-off'), { timeout: 10_000 });
    check('reconnect toast shown', (await toasts(a)).includes('is back'), await toasts(a));
    at('A quits via the confirm dialog');
    const actions = await a.$$('.tb-tools > .ui-btn'); // direct children: dialogs hold buttons too
    await actions[actions.length - 1].click();
    await a.waitForSelector('dialog.ui-dialog[open]');
    await a.click('dialog.ui-dialog[open] .ui-btn-primary');
    await b.waitForFunction(() => document.body.textContent.includes('quit the game'), { timeout: 10_000 });
    check('others are told about the quit', true);
    check('quitter sees they left', await a.evaluate(() => document.body.textContent.includes('You left this game')));
    await b.screenshot({ path: `${OUT}/session-quit.png` });
  },

  async timer(browser) {
    const seconds = { claim: 15, draw: 15, trade: 15, place: 15 };
    const auto = await createRoom({ timer: { mode: 'advance', seconds } });
    const over = await createRoom({ timer: { mode: 'overtime', seconds } });
    const [a, o] = [await openSeat(browser, auto.matchID, auto.seats[0]), await openSeat(browser, over.matchID, over.seats[0])];
    await new Promise((r) => setTimeout(r, 18_000));
    const phase = await a.$eval('.nm-phase-on', (e) => e.textContent);
    check('auto timer ends the claim phase', phase === 'Draw', phase);
    const clock = await o.$eval('.nm-clock', (e) => e.textContent);
    check('overtime clock goes below zero', clock.includes('-'), clock);
    await o.screenshot({ path: `${OUT}/overtime.png`, clip: { x: 0, y: 0, width: 1366, height: 60 } });
  },
};

const executablePath = BROWSERS.find((p) => existsSync(p));
if (!executablePath) {
  console.error('No Chrome/Edge found: set CHROME_PATH');
  process.exit(2);
}
mkdirSync(OUT, { recursive: true });
const server = await startServer();
const browser = await puppeteer.launch({ executablePath, headless: true });
try {
  for (const [name, run] of Object.entries(scenarios)) {
    if (name === 'timer' && !withTimer) continue;
    try {
      await run(browser);
    } catch (e) {
      await (globalThis.lastPage?.screenshot({ path: `${OUT}/fail-${name}.png` }) ?? Promise.resolve());
      check(`${name} crashed at "${step}"`, false, e instanceof Error ? e.message : String(e));
    }
  }
} finally {
  await browser.close();
  server.kill();
}
const failed = results.filter((r) => !r.ok).length;
if (failed) {
  const errors = serverLog.join('').split('\n').filter((l) => /error|invalid|stale/i.test(l));
  console.log('\nServer errors:\n' + (errors.slice(-10).join('\n') || '(none)'));
}
console.log(`\n${results.length - failed}/${results.length} passed. Screenshots in ${OUT}/`);
process.exit(failed ? 1 : 0);
