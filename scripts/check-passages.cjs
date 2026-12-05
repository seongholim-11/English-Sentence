// 짧은글 콘텐츠 점검. 음성을 만들기 전에는 --no-audio로 돌린다.
//   node scripts/check-passages.cjs [--no-audio]
const loadTs = require('./load-ts.cjs');

const { passages } = loadTs('src/data/passages.ts');
const LEVELS = ['beginner', 'intermediate', 'advanced'];
const errors = [];
const fail = (m) => errors.push(m);

if (passages.length !== 30) fail(`편 수 ${passages.length} (30이어야 함)`);
for (const level of LEVELS) {
  const n = passages.filter((p) => p.level === level).length;
  if (n !== 10) fail(`${level} ${n}편 (10이어야 함)`);
}
const order = passages.map((p) => LEVELS.indexOf(p.level));
if (order.some((v, i) => v < 0 || (i > 0 && v < order[i - 1]))) fail('난이도 순서가 초급 → 중급 → 고급이 아님');

const ids = new Set();
const seen = new Set();
for (const p of passages) {
  if (!p.id || ids.has(p.id)) fail(`id 비었거나 중복: ${p.id}`);
  ids.add(p.id);
  if (!p.title.trim()) fail(`${p.id}: 제목 없음`);
  if (p.sentences.length < 5 || p.sentences.length > 8) fail(`${p.id}: ${p.sentences.length}문장 (5~8)`);
  for (const s of p.sentences) {
    if (!s.en.trim() || !s.ko.trim()) fail(`${p.id}: 빈 문장`);
    if (s.en !== s.en.trim() || s.ko !== s.ko.trim()) fail(`${p.id}: 앞뒤 공백: ${s.en}`);
    const words = s.en.split(/\s+/).length;
    if (words < 6 || words > 18) fail(`${p.id}: ${words}단어 (6~18): ${s.en}`);
    if (seen.has(s.en)) fail(`${p.id}: 문장 중복: ${s.en}`);
    seen.add(s.en);
  }
}

if (!process.argv.includes('--no-audio')) {
  const { audioFiles } = loadTs('src/audio/manifest.ts');
  const missing = [...seen].filter((en) => audioFiles.main[en] == null);
  if (missing.length) fail(`음성 없는 문장 ${missing.length}개 (예: ${missing[0]})`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`통과: ${passages.length}편, ${seen.size}문장, ${[...seen].join('').length}자`);
