// 미리보기 PNG를 만든다. 먼저 node build.mjs && node build-ipad.mjs
//   ego-browser nodejs -e 'await import("file:///D:/personal_project/English-Sentence/docs/store-previews/src/render.mjs")'
const fs = await import('node:fs/promises');
const root = 'D:/personal_project/English-Sentence/docs/store-previews';
// 앱스토어에 올리는 순서: [파일 이름, 슬라이드, 연결 그림의 어느 쪽]
const order = [
  ['01-loop', 'pair', 1], ['02-cards', 'pair', 2], ['03-passage', '9'], ['04-review', '3'], ['05-study', '4'],
  ['06-decks', '5'], ['07-quiz', '6'], ['08-dialogue', '7'], ['09-stats', '8'],
];
const task = await taskSpace(`lingoloop previews ${Date.now()}`);
const page = task.page('p1');
for (const [dir, file, width, height, overview] of [
  ['iphone-6.9', 'previews.html', 1320, 2868, 'overview.png'],
  ['ipad-13', 'previews-ipad.html', 2064, 2752, 'overview-ipad.png'],
]) {
  await page.cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await fs.rm(`${root}/${dir}`, { recursive: true, force: true });
  await fs.mkdir(`${root}/${dir}`, { recursive: true });
  const shots = [];
  for (const [name, slide, half] of order) {
    await page.goto(`file:///${root}/src/${file}?slide=${slide}&half=${half ?? 1}`, { timeout: 60000 });
    const bad = await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((im) => im.decode()));
      return [...document.querySelectorAll('h1 span,h1 strong,header p')].filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent);
    });
    if (bad.length) console.log('글자 넘침', dir, name, bad);
    const png = await page.cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height, scale: 1 } });
    await fs.writeFile(`${root}/${dir}/${name}.png`, Buffer.from(png.data, 'base64'));
    shots.push(png.data);
    console.log(dir, name);
  }
  // 전체를 한눈에 보는 축소판 (5열 2줄)
  await page.goto('about:blank');
  const sheet = await page.evaluate(async ([list, w, h]) => {
    const tw = 330, th = Math.round((tw * h) / w);
    const c = new OffscreenCanvas(tw * 5, th * 2);
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < list.length; i++) {
      const im = new Image();
      im.src = 'data:image/png;base64,' + list[i];
      await im.decode();
      g.drawImage(im, (i % 5) * tw, Math.floor(i / 5) * th, tw, th);
    }
    const bytes = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }, [shots, width, height]);
  await fs.writeFile(`${root}/${overview}`, Buffer.from(sheet, 'base64'));
}
await task.finish({ keep: [] });
