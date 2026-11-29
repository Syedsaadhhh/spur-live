import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

// Inspect a real scrolled phone viewport. Full-page captures of composited
// glass surfaces can differ from the currently painted viewport.
await mkdir('reports', { recursive: true });
const server = spawn(process.execPath, ['./node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4176', '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'] });
let browser;
try {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Mobile preview server did not start')), 60000);
    server.stdout.on('data', data => { if (data.toString().includes('http://127.0.0.1:')) { clearTimeout(timeout); resolve(); } });
    server.once('error', error => { clearTimeout(timeout); reject(error); });
    server.once('exit', code => { clearTimeout(timeout); reject(new Error(`Preview exited with ${code}`)); });
  });
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.addInitScript(() => localStorage.setItem('spur-theme', 'light'));
  await page.goto('http://127.0.0.1:4176');
  const inspections = [];
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    const panel = page.locator('.intelligence-panel');
    await panel.scrollIntoViewIfNeeded();
    await page.getByRole('heading', { name: 'Your second brain' }).waitFor({ state: 'visible' });
    const info = await panel.evaluate(element => {
      const rect = element.getBoundingClientRect(), style = getComputedStyle(element);
      return { theme: document.documentElement.dataset.theme, width: innerWidth, documentWidth: document.documentElement.scrollWidth, panelWidth: rect.width, panelTop: rect.top, panelBottom: rect.bottom, opacity: style.opacity, visibility: style.visibility, textColor: style.color };
    });
    assert.equal(info.theme, theme); assert(info.documentWidth <= info.width);
    assert.equal(info.opacity, '1'); assert.equal(info.visibility, 'visible');
    assert(info.panelTop < 844 && info.panelBottom > 0);
    await page.screenshot({ path: `reports/mobile-radar-${theme}-viewport.png` });
    inspections.push(info);
  }
  console.log(JSON.stringify({ mobileViewportChecks: inspections }, null, 2));
} finally {
  await browser?.close(); server.kill();
}
