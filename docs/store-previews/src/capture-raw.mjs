// 앱 화면 원본(docs/screenshots)을 다시 찍는다.
// 순서: npm run web -- --port 8082 → node docs/store-previews/src/make-seed.cjs
//   → ego-browser nodejs -e 'await import("file:///D:/personal_project/English-Sentence/docs/store-previews/src/capture-raw.mjs")'
const fs = await import('node:fs/promises');
const repo = 'D:/personal_project/English-Sentence';
const seed = await fs.readFile(`${repo}/docs/store-previews/src/seed.json`, 'utf8');
const task = await taskSpace(`lingoloop raw shots ${Date.now()}`);
const page = task.page('p1');
const has = (text) => page.waitForFunction((t) => document.body.innerText.includes(t), text, { timeout: 120000 });
const role = (name) => `loc=role:button[name="${name}"]`;

const open = async () => {
  await page.goto('http://localhost:8082/', { timeout: 180000 });
  await page.evaluate((s) => localStorage.setItem('dasibom/progress/v1', s), seed);
  await page.reload();
  await has('다음 짧은글 이어서');
};
const deck = async (name) => {
  await page.click('text="덱"');
  await page.click(role(`${name} 덱 열기`));
};

const screens = {
  '01-home': async () => {},
  '02-decks': async () => {
    await page.click('text="덱"');
    await page.waitForSelector(role('짧은글 덱 열기'));
  },
  '03-study': async () => {
    await page.click('text=영단어 1세트 2회독 이어서');
    await has('뜻 보기');
    await page.click('text="뜻 보기"');
    await has('뜻 숨기기');
  },
  '04-quiz': async () => {
    await deck('영단어');
    await page.click('text="퀴즈" >> nth=0');
    await has('1 / 10');
  },
  '05-dialogue': async () => {
    await deck('대화문');
    await page.click('loc=css:[aria-label^="7편 "]');
    await has('이 대화의 표현');
    await page.click('loc=role:button[name="mind 설명 보기"]');
    await page.waitForTimeout(1200);
  },
  '06-stats': async () => {
    await page.click('text="기록"');
    await has('최근 7일');
  },
  '07-passage': async () => {
    await deck('짧은글');
    await page.click('loc=css:[aria-label^="4편 "]');
    await has('따라 읽기');
    await page.click('text="모두 보기"');
    await page.click(role('따라 읽기'));
    // 첫 문장을 읽고 난 쉼에서 찍는다
    await has('따라 읽어 보세요');
  },
};

for (const [dir, width, height, scale] of [['iphone-6.9', 440, 956, 3], ['ipad-13', 1032, 1376, 2]]) {
  await page.cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false });
  await page.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  for (const [name, go] of Object.entries(screens)) {
    await open();
    await go();
    // 실기기에는 평소에 보이지 않는 웹 스크롤바를 숨긴다
    await page.evaluate(() => {
      const style = document.createElement('style');
      style.textContent = '*::-webkit-scrollbar{display:none}';
      document.head.appendChild(style);
      return document.fonts.ready.then(() => true);
    });
    await page.waitForTimeout(600);
    const png = await page.cdp('Page.captureScreenshot', { format: 'png' });
    await fs.writeFile(`${repo}/docs/screenshots/${dir}/${name}.png`, Buffer.from(png.data, 'base64'));
    console.log(dir, name);
  }
}
await task.finish({ keep: [] });
