// 짧은글 진도 규칙과 저장본·백업 호환 테스트. npm test
const assert = require('assert');
const loadTs = require('./load-ts.cjs');

const { initialPassage, sanitizePassage, completePassageState } = loadTs('src/passageProgress.ts');
const { sanitize } = loadTs('src/progress.ts');
const { parseBackup, makeBackup, BACKUP_VERSION } = loadTs('src/backup.ts');
const { passages } = loadTs('src/data/passages.ts');

const ids = ['a', 'b', 'c'];
let n = 0;
const test = (name, fn) => {
  fn();
  n++;
  console.log(`  ok ${name}`);
};

test('필드가 없거나 깨지면 기본값', () => {
  assert.deepStrictEqual(initialPassage(ids), { round: 1, pos: 'a', done: [] });
  assert.deepStrictEqual(sanitizePassage(undefined, ids), initialPassage(ids));
  assert.deepStrictEqual(sanitizePassage({ round: -1, pos: 3, done: 'x' }, ids), initialPassage(ids));
});

test('없는 id와 중복은 버리고, pos가 없는 id면 첫 미완료', () => {
  assert.deepStrictEqual(sanitizePassage({ round: 2, pos: 'zz', done: ['a', 'a', 'zz', 7] }, ids), { round: 2, pos: 'b', done: ['a'] });
});

test('pos가 이미 외운 편이면 첫 미완료, 아니면 유지', () => {
  assert.strictEqual(sanitizePassage({ pos: 'b', done: ['b'] }, ids).pos, 'a');
  assert.strictEqual(sanitizePassage({ pos: 'c', done: ['a'] }, ids).pos, 'c');
});

test('모두 외운 상태로 불러오면 다음 회독', () => {
  assert.deepStrictEqual(sanitizePassage({ round: 2, pos: 'c', done: ['c', 'a', 'b'] }, ids), { round: 3, pos: 'a', done: [] });
});

test('다음 편은 지금 편 뒤에서부터 돌아가며 찾는다', () => {
  const r = completePassageState({ round: 1, pos: 'c', done: ['a'] }, 'c', ids);
  assert.deepStrictEqual(r, { state: { round: 1, pos: 'b', done: ['a', 'c'] }, first: true, next: 'b' });
});

test('이번 회독에서 이미 외운 편은 first=false', () => {
  assert.strictEqual(completePassageState({ round: 1, pos: 'b', done: ['a'] }, 'a', ids).first, false);
});

test('마지막 편을 끝내면 회독 +1, next=null', () => {
  const r = completePassageState({ round: 1, pos: 'c', done: ['a', 'b'] }, 'c', ids);
  assert.deepStrictEqual(r, { state: { round: 2, pos: 'a', done: [] }, first: true, next: null });
});

test('1.0.1 저장본은 기존 기록을 유지하고 짧은글은 기본값', () => {
  const old = { dialogue: { round: 2, pos: 3, done: [0, 1, 2] }, streak: 4, lastDeck: 'dialogue', goal: 40, history: { '2026-11-01': 12 } };
  const p = sanitize(old);
  assert.deepStrictEqual(p.dialogue, { round: 2, pos: 3, done: [0, 1, 2] });
  assert.strictEqual(p.streak, 4);
  assert.strictEqual(p.goal, 40);
  assert.strictEqual(p.history['2026-11-01'], 12);
  assert.deepStrictEqual(p.passage, { round: 1, pos: passages[0].id, done: [] });
});

test('lastDeck passage와 짧은글 진도가 유지된다', () => {
  const p = sanitize({ lastDeck: 'passage', passage: { round: 1, pos: passages[1].id, done: [passages[0].id] } });
  assert.strictEqual(p.lastDeck, 'passage');
  assert.deepStrictEqual(p.passage.done, [passages[0].id]);
});

test('백업: 버전 2로 내보내고 1·2는 읽고 3은 거절', () => {
  assert.strictEqual(BACKUP_VERSION, 2);
  assert.strictEqual(parseBackup(makeBackup(sanitize({}))).ok, true);
  const wrap = (version) => JSON.stringify({ app: 'lingoloop', version, data: { streak: 2 } });
  assert.strictEqual(parseBackup(wrap(1)).ok, true);
  assert.strictEqual(parseBackup(wrap(3)).ok, false);
});

const { shouldAskReview } = loadTs('src/reviewPrompt.ts');
test('평점 요청: 공부한 날 3일부터', () => {
  assert.strictEqual(shouldAskReview(2, null, '2026-12-08'), false);
  assert.strictEqual(shouldAskReview(3, null, '2026-12-08'), true);
});
test('평점 요청: 마지막 요청 후 120일', () => {
  assert.strictEqual(shouldAskReview(10, '2026-12-08', '2026-12-08'), false);
  assert.strictEqual(shouldAskReview(10, '2026-08-11', '2026-12-08'), false);
  assert.strictEqual(shouldAskReview(10, '2026-08-10', '2026-12-08'), true);
});
test('평점 요청: 깨진 날짜는 요청한 적 없음', () => {
  assert.strictEqual(shouldAskReview(10, 'garbage', '2026-12-08'), true);
});

console.log(`통과 ${n}건`);
