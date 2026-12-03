import { type Browser, chromium, type Page } from '@playwright/test';
import { readTextBoxes } from './text-fit';
import { summariseTextFit, TEXT_FIT_TOLERANCE_PX } from './text-fit-report';

const BROWSER_TIMEOUT_MS = 60000;

const FIXTURE = `<!doctype html><html><body style="margin:0">
<div id="inrow" style="position:relative;width:300px;height:20px"><div style="width:15px"><span id="edge" style="position:absolute;top:0;left:0;white-space:nowrap">11-04</span></div></div>
<div id="spillrow" style="position:relative;width:100px;height:20px"><div style="width:15px"><span id="wide" style="position:absolute;top:0;left:0;width:200px;white-space:nowrap">A label wider than its whole row</span></div></div>
<div style="width:300px"><span id="toast" style="position:fixed;top:0;left:-50px;width:120px;white-space:nowrap">Toast past the screen edge</span></div>
</body></html>`;

let browser: Browser;
let page: Page;

beforeAll(async () => {
  browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  await page.setContent(FIXTURE);
}, BROWSER_TIMEOUT_MS);

afterAll(async () => {
  await browser.close();
});

const problemsFor = async (selector: string): Promise<number> => {
  const readings = await readTextBoxes(page, selector);
  return summariseTextFit([{ state: 'current', readings }], selector, TEXT_FIT_TOLERANCE_PX).problems;
};

describe('readTextBoxes', () => {
  it('with an absolute label inside its positioned row but wider than its static cell, reports no problem', async () => {
    const selector = '#edge';

    const problems = await problemsFor(selector);

    expect(problems).toBe(0);
  });

  it('with an absolute label wider than its positioned row, reports a problem', async () => {
    const selector = '#wide';

    const problems = await problemsFor(selector);

    expect(problems).toBeGreaterThan(0);
  });

  it('with a fixed label past the viewport edge, reports a problem', async () => {
    const selector = '#toast';

    const problems = await problemsFor(selector);

    expect(problems).toBeGreaterThan(0);
  });
});
