// Run via tests/switch.py --browser with playwright-core and axe-core on NODE_PATH.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = process.argv[2];
const origin = 'http://127.0.0.1:8992';
(async () => {
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  try {
    for (const width of [390, 1280]) {
      const page = await browser.newPage({viewport:{width, height:844}});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        if (route.request().isNavigationRequest()) return route.fulfill({path:path.join(root,'recipe.html')});
        if (/^\/wp-content\/themes\/daymark\/assets\/(css|js)\/[\w.-]+$/.test(url.pathname))
          return route.fulfill({path:path.join(root,url.pathname)});
        return route.continue();
      });
      await page.goto(origin+'/?p=80');
      await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
      const issues = await page.evaluate(async () => (await axe.run(document, {
        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
      })).violations.map(v=>[v.id,v.nodes.map(n=>n.target.join(' '))]));
      console.log(width, 'axe violations', JSON.stringify(issues));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth), 'Page overflows viewport');
      const scale = page.locator('[data-scale="2"]');
      await scale.focus();
      await page.keyboard.press('Enter');
      assert.equal(await scale.getAttribute('aria-pressed'),'true');
      assert(await scale.evaluate(el=>el===document.activeElement), 'Lost keyboard focus');
      await page.locator('[data-unit="metric"]').click();
      await page.locator('[data-ing-idx="0"]').check();
      await page.locator('[data-takeaway]').click();
      await page.locator('#dm-rc-print-sheet').waitFor();
      await page.keyboard.press('Escape');
      assert.deepEqual(errors, []);
      assert.deepEqual(issues, []);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{ console.error(error); process.exitCode=1; });
