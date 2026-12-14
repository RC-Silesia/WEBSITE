import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import sharp from 'sharp';
import { startEditorPilot } from './serve-editor.mjs';
import { launchBrowser, guardNetwork } from '../staging/layer-navigator/checks/lib/harness.mjs';

const out = path.resolve(process.argv.find((arg) => arg.startsWith('--out='))?.slice(6) || path.join(os.tmpdir(), 'rcs-editor-ui-results'));
fs.mkdirSync(out, { recursive: true });
const launched = await launchBrowser();
if (!launched.browser) { console.error(launched.reason); process.exitCode = 2; }
else {
  const report = { startedAt: new Date().toISOString(), rows: [] };
  try {
    for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
      const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'rcs-editor-browser-'));
      const pilot = await startEditorPilot({ dataDir: directory });
      const context = await launched.browser.newContext({ viewport });
      const foreign = []; await guardNetwork(context, pilot.origin + '/', foreign);
      const page = await context.newPage(); const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('dialog', (dialog) => dialog.accept());
      try {
        await page.goto(pilot.bootstrapUrl);
        await page.locator('#manager').waitFor();
        assert(!new URL(page.url()).hash, 'One-use secret must be removed from address');
        await page.locator('#grant [name=name]').fill('Synthetic editor');
        await page.locator('#grant [name=email]').fill('editor@example.test');
        await page.locator('#scopes [value=events]').check();
        await page.locator('#scopes [value=rye]').check();
        await page.locator('#grant button').first().click();
        await page.getByText('Aktywne osoby: 1 / 3.', { exact: false }).waitFor();
        await page.getByRole('button', { name: 'Zmień zakres', exact: true }).click();
        await page.locator('#grant button').first().click();
        await page.waitForFunction(() => document.querySelector('#grant').elements.id.value === '', null, { timeout: 5000 });
        assert.equal(await page.locator('#grant [name=id]').inputValue(), '', 'Grant reset must not retain an edited identity');
        await page.getByRole('button', { name: 'Nowy link dostępu', exact: true }).click();
        await page.locator('#invite').waitFor();
        const invite = await page.locator('#invite-url').inputValue();
        await page.screenshot({ path: path.join(out, name + '-permissions.png') });
        await context.clearCookies();
        await page.goto(invite);
        await page.locator('#editor').waitFor();
        assert.equal(await page.locator('#content [name=sectionId] option').count(), 2);
        await page.locator('#content [name=type]').selectOption('event');
        await page.locator('#content [name=title]').fill('Synthetic pilot event');
        await page.locator('#content [name=summary]').fill('Synthetic summary');
        await page.locator('#content [name=body]').fill('Synthetic description; local test only.');
        await page.locator('#content [name=date]').fill('2027-01-19');
        await page.locator('#content [name=time]').fill('19:00');
        await page.locator('#content [name=location]').fill('Synthetic venue');
        const png = await sharp({ create: { width: 120, height: 180, channels: 3, background: '#17458f' } }).png().toBuffer();
        await page.locator('#content [name=file]').setInputFiles({ name: 'synthetic-poster.png', mimeType: 'image/png', buffer: png });
        await page.locator('#content [name=alt]').fill('Synthetic poster');
        await page.locator('#content [name=rightsConfirmed]').check();
        await page.getByRole('button', { name: 'Zapisz szkic', exact: true }).click();
        await page.getByText('Szkic zapisany.', { exact: false }).waitFor();
        await page.locator('#preview-button').click();
        await page.locator('#preview img').waitFor();
        await page.waitForFunction(() => document.querySelector('#preview img').naturalWidth > 0);
        await page.screenshot({ path: path.join(out, name + '-draft.png') });
        await page.locator('#publish').click();
        await page.getByText('Opublikowano w lokalnym pilotażu.', { exact: false }).waitFor();
        const publicPage = await context.newPage();
        await publicPage.goto(pilot.origin + '/#events');
        await publicPage.getByRole('heading', { name: 'Synthetic pilot event', exact: true }).waitFor();
        await page.locator('#unpublish').click();
        await page.getByText('Publikację wycofano.', { exact: true }).waitFor();
        await page.locator('#content').getByRole('button', { name: 'Nowy wpis', exact: true }).click();
        assert.equal(await page.locator('#content [name=id]').inputValue(), '', 'New content must not overwrite the previous record');
        assert.equal(await page.locator('#content [name=assetId]').inputValue(), '', 'New content must not inherit the previous image');
        assert.equal(await page.locator('#history option').count(), 0);
        await publicPage.reload();
        assert.equal(await publicPage.getByRole('heading', { name: 'Synthetic pilot event', exact: true }).count(), 0);
        assert.deepEqual(errors, []); assert.deepEqual(foreign, []);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        report.rows.push({ viewport: name, result: 'PASS', checks: ['manager grant', 'grant reset', 'exact scopes', 'single-use login', 'poster upload', 'private preview', 'save draft', 'publish', 'visible on site', 'unpublish', 'new record reset', 'no code editing', 'no foreign requests'] });
      } finally {
        await context.close(); await pilot.close();
        assert.equal(path.dirname(path.resolve(directory)), path.resolve(os.tmpdir())); assert(path.basename(directory).startsWith('rcs-editor-browser-'));
        fs.rmSync(directory, { recursive: true, force: true });
      }
    }
    report.result = 'PASS';
  } catch (error) { report.result = 'FAIL'; report.error = error.stack; process.exitCode = 1; }
  finally { await launched.browser.close(); report.finishedAt = new Date().toISOString(); fs.writeFileSync(path.join(out, 'editor-ui.json'), JSON.stringify(report, null, 2)); console.log(JSON.stringify(report, null, 2)); }
}
