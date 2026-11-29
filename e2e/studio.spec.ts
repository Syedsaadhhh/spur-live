import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const spoken = 'We help founders prepare investor pitches. How will we beat competitors? Our subscription costs twenty dollars a month.';
const live = { battlecards: [{ category: 'COMPETITION', severity: 'ELEVATED', triggerQuote: 'How will we beat competitors?', question: 'What makes your approach defensible?', suggestedDefense: 'Prepare a comparison supported by customer evidence.' }], debts: [{ type: 'UNANSWERED_QUESTION', phrase: 'How will we beat competitors?', detectedQuestion: 'How will we beat competitors?' }] };
const memo = { pitchTitle: 'Founder pitch preparation', overallScore: 54, executiveSummary: 'The pitch identifies founders as customers and states a subscription price. It leaves differentiation unanswered.', keyStrengths: ['A specific customer and price are stated.'], vulnerabilities: ['No evidence of differentiation is provided.'], toughJudgeQuestions: [{ question: 'Who has agreed to pay?', suggestedAnswer: 'Prepare evidence from prospective paying founders.' }] };

async function fixture(page: Page, options: { malformedMemo?: boolean; failLive?: boolean } = {}) {
  const requests: { memo: boolean; prompt: string; token: string | undefined }[] = [];
  const blocked: string[] = [];
  await page.addInitScript(() => {
    const w = window as any; w.__speech = []; w.__tracksStopped = 0;
    const track = { kind: 'audio', readyState: 'live', stop: () => { w.__tracksStopped++; } };
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: async () => ({ getTracks: () => [track], getAudioTracks: () => [track] }) } });
    w.AudioContext = class { resume() { return Promise.resolve(); } close() { return Promise.resolve(); } createMediaStreamSource() { return { connect() {} }; } createAnalyser() { return { fftSize: 64, smoothingTimeConstant: .8, frequencyBinCount: 32, getByteFrequencyData(array: Uint8Array) { array.fill(28); } }; } };
    w.SpeechRecognition = class {
      continuous = true; interimResults = true; lang = ''; onstart: any; onend: any; onresult: any; onerror: any;
      constructor() { w.__speech.push(this); }
      start() { this.onstart?.(); }
      stop() { if (w.__finalOnStop) this.emit([[w.__finalOnStop, true]]); this.onend?.(); }
      abort() { this.onend?.(); }
      emit(items: [string, boolean][]) { this.onresult?.({ resultIndex: 0, results: items.map(([transcript, isFinal]) => ({ isFinal, 0: { transcript, confidence: .9 } })) }); }
    };
    // Test double only, before Firebase initialization. No real CAPTCHA is loaded.
    w.grecaptcha = { enterprise: { ready: (cb: () => void) => cb(), render: (_id: string, opts: any) => { w.__recaptchaDone = opts.callback; return 1; }, execute: () => { w.__recaptchaDone?.(); return Promise.resolve('test-only-recaptcha-token'); } } };
    Object.defineProperty(w, 'LanguageModel', { value: undefined, configurable: true });
    localStorage.setItem('spur-theme', 'dark');
  });
  await page.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') { await route.continue(); return; }
    if (url.hostname === 'content-firebaseappcheck.googleapis.com' || url.hostname === 'firebaseappcheck.googleapis.com') {
      const now = Math.floor(Date.now() / 1000);
      const token = `${Buffer.from('{}').toString('base64url')}.${Buffer.from(JSON.stringify({ iat: now, exp: now + 3600 })).toString('base64url')}.test-only`;
      await route.fulfill({ json: { token, ttl: '3600s' } }); return;
    }
    if (url.hostname === 'firebasevertexai.googleapis.com' && url.pathname.includes('generateContent')) {
      const body = request.postDataJSON(); const prompt = JSON.stringify(body); const isMemo = prompt.includes('MEASURED_DELIVERY=');
      requests.push({ memo: isMemo, prompt, token: request.headers()['x-firebase-appcheck'] });
      if (!isMemo && options.failLive) { await route.fulfill({ status: 429, json: { error: { code: 429, message: 'Test quota exhausted', status: 'RESOURCE_EXHAUSTED' } } }); return; }
      const output = isMemo && options.malformedMemo ? '{"bad":' : JSON.stringify(isMemo ? memo : live);
      await route.fulfill({ json: { candidates: [{ content: { role: 'model', parts: [{ text: output }] }, finishReason: 'STOP' }] } }); return;
    }
    blocked.push(url.hostname); await route.abort();
  });
  return { requests, blocked };
}
async function speak(page: Page, words = spoken) {
  await page.getByRole('button', { name: 'Start Pitch', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Stop Pitch', exact: true })).toBeVisible();
  await page.evaluate(text => (window as any).__speech.at(-1).emit([[text, true]]), words);
}

test('live speech reaches battlecards and debt radar through intercepted Firebase SDK', async ({ page }) => {
  const { requests } = await fixture(page); await page.goto('/'); await speak(page);
  await expect(page.getByRole('heading', { name: live.battlecards[0].question })).toBeVisible();
  await expect(page.getByText('1 OPEN', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Mark answered: How will we beat competitors?' }).click();
  await expect(page.getByText('0 OPEN', { exact: true })).toBeVisible();
  expect(requests[0].prompt).toContain(spoken); expect(requests[0].token).toBeTruthy();
  await page.screenshot({ path: 'reports/studio-live-dark.png', fullPage: true });
});
test('mixed interim/final events settle without duplication and memo includes final stop words', async ({ page }) => {
  const { requests } = await fixture(page); await page.goto('/'); await speak(page, 'We build tools');
  await page.evaluate(() => (window as any).__speech.at(-1).emit([['We build tools', true], ['for founders', false]]));
  await expect(page.getByRole('region', { name: 'Live transcript' })).toContainText('for founders');
  await page.evaluate(() => { (window as any).__finalOnStop = 'We build tools for founders. This is our final captured sentence.'; });
  await page.getByRole('button', { name: 'Executive Memo', exact: true }).click();
  await expect(page.getByRole('heading', { name: memo.pitchTitle })).toBeVisible();
  expect(requests.find(request => request.memo)?.prompt).toContain('final captured sentence');
  await expect(page.getByRole('region', { name: 'Live transcript' })).toContainText('We build tools for founders.');
  await page.screenshot({ path: 'reports/studio-memo-dark.png', fullPage: true });
});
test('malformed memo renders recovery with captured transcript, never a blank modal', async ({ page }) => {
  await fixture(page, { malformedMemo: true }); await page.goto('/'); await speak(page);
  await page.getByRole('button', { name: 'Executive Memo', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('malformed JSON');
  await expect(page.getByRole('button', { name: 'Retry memo' })).toBeVisible();
  await page.getByText('Review the captured transcript').click();
  await expect(page.getByRole('dialog')).toContainText(spoken);
});
test('empty capture explains why no memo was requested', async ({ page }) => {
  const { requests } = await fixture(page); await page.goto('/'); await page.getByRole('button', { name: 'Executive Memo', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'No captured transcript yet.' })).toBeVisible(); expect(requests).toHaveLength(0);
});
test('model errors are visible and retry is explicit', async ({ page }) => {
  await fixture(page, { failLive: true }); await page.goto('/'); await speak(page);
  await expect(page.getByRole('alert')).toContainText('quota'); await expect(page.getByRole('button', { name: 'Retry analysis' })).toBeVisible();
});
test('Clear Stream stops capture, resets clock, and starts the next session at zero', async ({ page }) => {
  await fixture(page); await page.goto('/'); await page.clock.install(); await speak(page);
  await page.clock.fastForward(3300); await expect(page.getByRole('timer')).toHaveText('00:03');
  await page.getByRole('button', { name: 'Clear Stream' }).click(); await expect(page.getByRole('timer')).toHaveText('00:00');
  await page.clock.fastForward(4000); await expect(page.getByRole('timer')).toHaveText('00:00');
  await expect(page.getByRole('button', { name: 'Start Pitch', exact: true })).toBeVisible();
  await speak(page, 'A fresh pitch'); await page.clock.fastForward(1100); await expect(page.getByRole('timer')).toHaveText('00:01');
  expect(await page.evaluate(() => (window as any).__tracksStopped)).toBeGreaterThan(0);
});
test('both themes, responsive layout, reduced motion and idle accessibility', async ({ page }) => {
  await fixture(page); await page.goto('/');
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze(); expect(audit.violations).toEqual([]);
    await page.screenshot({ path: `reports/studio-idle-${theme}.png`, fullPage: true });
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.locator('.app-shell').evaluate(el => getComputedStyle(el, '::before').animationName)).toBe('none');
  await page.setViewportSize({ width: 390, height: 844 }); await page.screenshot({ path: 'reports/studio-mobile-light.png', fullPage: true });
  await page.getByRole('button', { name: 'Executive Memo', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
});
test('unconfigured production build makes missing App Check explicit', async ({ page }) => {
  const { requests } = await fixture(page); await page.goto('http://127.0.0.1:4175');
  await expect(page.getByText(/AI is not configured: set VITE_RECAPTCHA/)).toBeVisible(); await speak(page);
  await expect(page.getByRole('button', { name: 'Retry analysis' })).toBeVisible(); expect(requests).toHaveLength(0);
});

test('generated battlecards and memo retain AA contrast in both themes', async ({ page }) => {
  test.setTimeout(90000); // Five axe scans plus screenshots on the Windows host.
  await fixture(page); await page.goto('/'); await speak(page);
  await expect(page.getByRole('heading', { name: live.battlecards[0].question })).toBeVisible();
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') await page.getByRole('button', { name: 'Switch to light theme' }).click();
    const liveAudit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze(); expect(liveAudit.violations).toEqual([]);
    if (theme === 'light') {
      await page.getByRole('button', { name: 'Mark answered: How will we beat competitors?' }).click();
      const answeredAudit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze(); expect(answeredAudit.violations).toEqual([]);
    }
    await page.getByRole('button', { name: 'Executive Memo', exact: true }).click();
    await expect(page.getByRole('heading', { name: memo.pitchTitle })).toBeVisible();
    const memoAudit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze(); expect(memoAudit.violations).toEqual([]);
    if (theme === 'light') await page.screenshot({ path: 'reports/studio-memo-light.png', fullPage: true });
    await page.getByRole('button', { name: 'Done', exact: true }).click();
  }
});

test('waiting feedback follows the real request and transcript scrolling respects the reader', async ({ page }) => {
  await fixture(page);
  let release!: () => void;
  const waiting = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/models/*:generateContent*', async route => {
    if (route.request().postData()?.includes('MEASURED_DELIVERY')) await waiting;
    await route.fallback();
  });
  await page.goto('/');
  // Repeated ordinary words are valid speech and should not be globally deduped.
  await speak(page, 'We help founders practice. '.repeat(100));
  const region = page.getByRole('region', { name: 'Live transcript' });
  await region.evaluate(el => { el.scrollTop = 0; el.dispatchEvent(new Event('scroll')); });
  await page.evaluate(() => (window as any).__speech.at(-1).emit([['We help founders practice. '.repeat(100), true], ['A new thought', false]]));
  await expect(page.getByRole('button', { name: 'Follow live words' })).toBeVisible();
  expect(await region.evaluate(el => el.scrollTop)).toBe(0);
  await page.getByRole('button', { name: 'Follow live words' }).click();
  expect(await region.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Executive Memo', exact: true }).click();
  await expect(page.getByText('Awaiting Gemini’s pitch assessment…')).toBeVisible();
  await expect(page.getByText('Draft the assessment')).toHaveAttribute('aria-current', 'step');
  await page.screenshot({ path: 'reports/studio-memo-loading.png', fullPage: true });
  release(); await expect(page.getByRole('heading', { name: memo.pitchTitle })).toBeVisible();
});
