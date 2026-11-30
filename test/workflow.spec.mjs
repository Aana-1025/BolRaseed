import { expect, test as base } from '@playwright/test';
import { once } from 'node:events';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server.mjs';

const test = base.extend({
  appURL: async ({}, use) => {
    const directory = await mkdtemp(join(tmpdir(), 'bolraseed-browser-'));
    const server = await createApp({ file: join(directory, 'workspaces.json') });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try { await use(`http://127.0.0.1:${server.address().port}`); }
    finally {
      await new Promise((resolve, reject) => {
        server.close(error => error ? reject(error) : resolve());
        server.closeAllConnections();
      });
      await rm(directory, { recursive: true, force: true });
    }
  }
});

const agreement = '100 pieces embroidery karne hain, har piece ke 8 rupaye.';
const screenshots = fileURLToPath(new URL('../docs/screenshots/', import.meta.url));

async function capture(page, name) {
  if (!process.env.BOLRASEED_SCREENSHOTS) return;
  await mkdir(screenshots, { recursive: true });
  await page.screenshot({ path: join(screenshots, name + '.png'), fullPage: true, animations: 'disabled' });
}

const role = (page, name) => page.getByRole('button', { name, exact: true }).click();
const title = (page, name) => expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

async function enter(page, text) {
  await page.locator('#transcript').fill(text);
  await page.getByRole('button', { name: 'Send transcript' }).click();
}

async function confirm(page) {
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
}

async function fit(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test('desktop transcript flow proves independent restatement, correction and reconciliation', async ({ page, appURL }) => {
  await page.setViewportSize({ width: 1280, height: 960 });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto(appURL);
  await title(page, 'Two voices. One agreement.');
  await fit(page);
  await capture(page, 'welcome-desktop');
  await page.getByRole('button', { name: 'Start demo', exact: true }).click();
  await title(page, 'Describe the work');
  await capture(page, 'proposal-desktop');
  await page.getByRole('button', { name: 'Enter a transcript instead' }).click();
  await enter(page, '100 pieces embroidery, rate 8 or 80 rupees.');
  const draft = page.locator('#draftContent');
  await expect(draft.getByText('What is the exact rate for one piece?', { exact: false })).toBeVisible();
  await expect(draft.getByText('100', { exact: true })).toBeVisible();
  await expect(draft.getByRole('button', { name: 'Confirm', exact: true })).toHaveCount(0);
  await enter(page, 'eight rupees');
  await expect(draft.getByText('₹8', { exact: true })).toBeVisible();
  await confirm(page);
  await title(page, 'Pass the device to the worker');
  await page.getByRole('button', { name: 'Continue as worker' }).click();
  await title(page, 'Say it in your own words');
  await expect(page.locator('#stage')).not.toContainText('₹8');
  await expect(page.locator('#stage')).not.toContainText('100');
  await expect(page.locator('#transcript')).toBeEmpty();
  await page.getByRole('button', { name: 'Hide transcript entry' }).click();
  await capture(page, 'restatement-desktop');
  await page.setViewportSize({ width: 360, height: 760 });
  await fit(page);
  const mic = await page.locator('#mic').boundingBox();
  expect(mic.y).toBeGreaterThanOrEqual(0);
  expect(mic.y + mic.height).toBeLessThanOrEqual(760);
  await capture(page, 'restatement-mobile');
  await page.setViewportSize({ width: 1280, height: 960 });
  await page.getByRole('button', { name: 'Enter a transcript instead' }).click();
  await enter(page, 'yes');
  await expect(page.getByRole('alert')).toContainText('Say the requested details');
  await enter(page, '100 pieces embroidery karne hain, har piece ke 10 rupaye.');
  await expect(draft).toContainText('₹10');
  await expect(page.locator('#stage')).not.toContainText('₹8');
  await confirm(page);
  await title(page, 'Something doesn’t match');
  await expect(page.locator('.difference')).toContainText('₹200');
  await expect(page.locator('.compare')).toContainText('₹800');
  await expect(page.locator('.compare')).toContainText('₹1,000');
  await expect(page.getByRole('heading', { name: 'Shared receipt' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Hide transcript entry' }).click();
  await capture(page, 'mismatch-desktop');
  for (const width of [360, 390, 768]) {
    await page.setViewportSize({ width, height: 850 });
    await fit(page);
    if (width === 390) await capture(page, 'mismatch-mobile');
  }
  await page.setViewportSize({ width: 1280, height: 960 });
  await page.getByRole('button', { name: 'Enter a transcript instead' }).click();
  await page.getByRole('button', { name: 'Start corrected agreement' }).click();
  await confirm(page);
  await title(page, 'Pass the device to the contractor');
  await role(page, 'Contractor');
  await enter(page, agreement);
  await confirm(page);
  await title(page, 'Pass the device to the worker');
  await role(page, 'Worker');
  await enter(page, agreement);
  await confirm(page);
  await title(page, 'Approve the same agreement');
  await enter(page, 'yes');
  await expect(draft.getByText('₹8', { exact: true })).toBeVisible();
  await enter(page, 'yes');
  await expect(page.getByText('Switch roles for the remaining approval.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Shared receipt' })).toHaveCount(0);
  await role(page, 'Contractor');
  await page.getByRole('button', { name: 'Approve agreement' }).click();
  await confirm(page);
  await expect(page.getByRole('heading', { name: 'Shared receipt' })).toBeVisible();
  await title(page, 'Your receipt is ready');
  await capture(page, 'receipt-desktop');
  await page.getByRole('button', { name: 'Continue as worker' }).click();
  await enter(page, '100 pieces diye, 96 accept hue aur 4 reject hue.');
  await confirm(page);
  await expect(page.locator('.balance-card')).toContainText('₹0');
  await role(page, 'Contractor');
  await page.getByRole('button', { name: 'Acknowledge record' }).click();
  await confirm(page);
  await expect(page.locator('.balance-card')).toContainText('₹768');
  await role(page, 'Worker');
  await enter(page, '720 rupaye mile.');
  await confirm(page);
  await expect(page.locator('.balance-card')).toContainText('₹768');
  await role(page, 'Contractor');
  await page.getByRole('button', { name: 'Acknowledge record' }).click();
  await confirm(page);
  await role(page, 'Worker');
  const query = page.waitForResponse(response => response.url().endsWith('/api/preview') &&
    response.request().postDataJSON().task === 'balance');
  await enter(page, 'Mere kitne paise baaki hain?');
  expect((await (await query).json()).value.outstandingPaise).toBe(4800);
  await expect(page.locator('.balance-card')).toContainText('₹48');
  await expect(page.locator('.balance-card')).toContainText('₹720');
  await page.reload();
  await expect(page.locator('.balance-card')).toContainText('₹48');
  await capture(page, 'balance-desktop');
  await page.setViewportSize({ width: 390, height: 850 });
  await fit(page);
  await capture(page, 'balance-mobile');
  expect(pageErrors).toEqual([]);
});

test('mobile keyboard path and Hindi language work when speech recognition is unavailable', async ({ page, appURL }) => {
  await page.addInitScript(() => {
    window.SpeechRecognition = undefined;
    window.webkitSpeechRecognition = undefined;
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(appURL);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Spoken language')).toBeFocused();
  await page.getByLabel('Spoken language').selectOption('hi-IN');
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await page.getByRole('button', { name: 'डेमो शुरू करें', exact: true }).click();
  await expect(page.locator('#stageTitle')).toBeFocused();
  await expect(page.locator('#mic')).toBeDisabled();
  await expect(page.getByRole('status')).toContainText('उपलब्ध नहीं');
  await page.getByRole('button', { name: 'लिखकर बताएँ' }).click();
  await expect(page.locator('#transcript')).toBeFocused();
  await page.locator('#transcript').fill('३७ पीस सिलाई, हर पीस के १२.५० रुपये');
  await page.getByRole('button', { name: 'लिखा हुआ भेजें' }).click();
  await expect(page.locator('#draftContent')).toContainText('₹12.50');
  await fit(page);
});

test('recognition denial requires consent and presents explicit recovery', async ({ page, appURL }) => {
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() { setTimeout(() => this.onerror({ error: 'not-allowed' }), 0); }
      abort() {}
    };
  });
  await page.goto(appURL);
  await page.getByRole('button', { name: 'Start demo', exact: true }).click();
  await page.getByRole('button', { name: 'Tap to speak' }).click();
  const consent = page.getByRole('dialog', { name: 'Use your microphone?' });
  await expect(consent).toBeVisible();
  await consent.getByRole('button', { name: 'Not now' }).click();
  await expect(page.getByRole('status')).toHaveText('Ready for one speaker');
  await page.getByRole('button', { name: 'Tap to speak' }).click();
  await consent.getByRole('button', { name: 'Allow and speak' }).click();
  await expect(page.getByRole('status')).toContainText('Microphone access was denied');
  await expect(page.locator('#draftContent')).toBeEmpty();
});

test('mocked browser speech events enforce turn-taking and send stored amounts to synthesis', async ({ page, appURL }) => {
  await page.addInitScript(() => {
    window.testSpeech = { reads: [], recognition: null, playback: null };
    window.SpeechRecognition = class {
      start() {
        window.testSpeech.recognition = this;
        queueMicrotask(() => this.onstart());
      }
      abort() {
        if (window.testSpeech.recognition === this) window.testSpeech.recognition = null;
      }
    };
    window.SpeechSynthesisUtterance = class {
      constructor(text) { this.text = text; }
    };
    Object.defineProperty(window, 'speechSynthesis', { value: {
      getVoices: () => [{ lang: 'en-IN' }],
      cancel: () => { window.testSpeech.playback = null; },
      speak: utterance => {
        if (window.testSpeech.recognition) throw new Error('Microphone and synthesis overlapped');
        window.testSpeech.reads.push(utterance.text);
        window.testSpeech.playback = utterance;
        utterance.onstart();
      }
    } });
  });
  await page.goto(appURL);
  await page.getByRole('button', { name: 'Start demo', exact: true }).click();
  await page.getByRole('button', { name: 'Tap to speak' }).click();
  await page.getByRole('button', { name: 'Allow and speak' }).click();

  async function recognised(words, final = true, alternatives = []) {
    await expect(page.getByRole('status')).toContainText('Listening');
    await page.evaluate(({ words, final, alternatives }) => {
      const result = [words, ...alternatives].map(transcript => ({ transcript, confidence: 0.91 }));
      result.isFinal = final;
      window.testSpeech.recognition.onresult({ resultIndex: 0, results: [result] });
    }, { words, final, alternatives });
  }
  async function speak(words) {
    await page.getByRole('button', { name: 'Tap to speak' }).click();
    await recognised(words);
  }
  async function hear(phrase) {
    await expect(page.getByRole('status')).toHaveText('Playing readback');
    await expect(page.getByRole('button', { name: 'Tap to speak' })).toBeDisabled();
    const read = await page.evaluate(() => window.testSpeech.reads.at(-1));
    if (phrase) expect(read).toContain(phrase);
    await page.evaluate(() => window.testSpeech.playback.onend());
  }
  await recognised('100 pieces', false);
  await expect(page.locator('#liveTranscript')).toHaveText('100 pieces');
  await expect(page.locator('#draftContent')).toBeEmpty();
  await recognised(agreement, true, ['100 pieces embroidery har piece ke 80 rupaye']);
  await hear('exact rate for one piece');
  await speak('eight rupees');
  await hear('8 rupees');
  await speak('yes');
  await hear('Pass the device to the worker');
  await role(page, 'Worker');
  await page.getByRole('button', { name: 'Tap to speak' }).click();
  await expect(page.getByRole('dialog', { name: 'Use your microphone?' })).toBeVisible();
  expect(await page.evaluate(() => window.testSpeech.recognition)).toBeNull();
  await page.getByRole('button', { name: 'Allow and speak' }).click();
  await recognised(agreement);
  await hear('8 rupees');
  await speak('yes');
  await hear('Approve the same agreement');
  await speak('yes');
  await hear('accepted pieces');
  await speak('yes');
  await hear('Approve the same agreement');
  await role(page, 'Contractor');
  await speak('yes');
  await hear('accepted pieces');
  await speak('yes');
  await hear('Outstanding earnings. 0 rupees.');
  await role(page, 'Worker');
  await speak('100 pieces diye, 96 accept hue aur 4 reject hue.');
  await hear('96');
  await speak('yes');
  await hear('Review the reported record');
  await role(page, 'Contractor');
  await speak('yes');
  await hear('96');
  await speak('yes');
  await hear('768 rupees');
  await role(page, 'Worker');
  await speak('720 rupaye mile.');
  await hear('720 rupees');
  await speak('yes');
  await hear('Review the reported record');
  await role(page, 'Contractor');
  await speak('yes');
  await hear('720 rupees');
  await speak('yes');
  await hear('48 rupees');
  await role(page, 'Worker');
  await speak('Mere kitne paise baaki hain?');
  await hear('Confirmed earnings. 768 rupees. Confirmed payments. 720 rupees. Outstanding earnings. 48 rupees.');
});

test('a lost confirmation response lets the participant retry without duplicating the save', async ({ page, appURL }) => {
  await page.goto(appURL);
  await page.getByRole('button', { name: 'Start demo', exact: true }).click();
  await page.getByRole('button', { name: 'Enter a transcript instead' }).click();
  await enter(page, agreement);
  let firstCommit;
  await page.route('**/api/commit', async route => {
    firstCommit = await (await route.fetch()).json();
    await route.abort('failed');
  }, { times: 1 });
  await confirm(page);
  await expect(page.getByRole('alert')).toContainText('The request didn’t finish');
  expect(firstCommit.replayed).toBe(false);
  expect(firstCommit.state.revision).toBe(1);
  const retried = page.waitForResponse(response => response.url().endsWith('/api/commit'));
  await confirm(page);
  await title(page, 'Pass the device to the worker');
  expect(await (await retried).json()).toMatchObject({ replayed: true, state: { revision: 1 } });
});

test('a failed transcript request keeps the entry, and leaving clears access from the tab', async ({ page, appURL }) => {
  await page.goto(appURL);
  await page.getByRole('button', { name: 'Start demo', exact: true }).click();
  await page.getByRole('button', { name: 'Enter a transcript instead' }).click();
  await page.route('**/api/preview', route => route.abort('failed'), { times: 1 });
  await enter(page, agreement);
  await expect(page.getByRole('alert')).toContainText('The request didn’t finish');
  await expect(page.locator('#transcript')).toHaveValue(agreement);
  await page.getByRole('button', { name: 'Send transcript' }).click();
  await confirm(page);
  await title(page, 'Pass the device to the worker');
  await page.getByRole('button', { name: 'Leave workspace' }).click();
  const exit = page.getByRole('dialog', { name: 'Leave this workspace?' });
  await exit.getByRole('button', { name: 'Leave workspace' }).click();
  await title(page, 'Two voices. One agreement.');
  await expect(page.locator('#stageContent')).toBeEmpty();
  await expect(page.locator('#recordContent')).toBeEmpty();
  await page.reload();
  await title(page, 'Two voices. One agreement.');
});
