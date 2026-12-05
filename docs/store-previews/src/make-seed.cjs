// 스크린샷용 학습 상태를 seed.json으로 만든다: node docs/store-previews/src/make-seed.cjs
// 실행한 날을 '오늘'로 삼으므로, 캡처 직전에 다시 돌린다.
const fs = require('fs');
const path = require('path');
const loadTs = require('../../../scripts/load-ts.cjs');

const { cardDecks, setCards } = loadTs('src/data/decks.ts');
const { passages } = loadTs('src/data/passages.ts');

const day = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const ids = (deck, n) => cardDecks[deck].slice(0, n).map((c) => c.id);

const cards = {};
for (const [deck, n] of [['words', 24], ['phrasal', 8], ['sentences', 12]]) {
  for (const id of ids(deck, n)) cards[`${deck}:${id}`] = { box: 1, due: day(0) };
}
const history = {};
for (let i = 11; i > 0; i--) history[day(-i)] = 20 + (i % 4) * 7;
history[day(0)] = 14;

const seed = {
  sets: { 'words:0': { round: 2, queue: setCards('words', 0).map((c) => c.id), pos: 12, known: 9, again: [] } },
  mastered: { words: ids('words', 130), phrasal: ids('phrasal', 36), sentences: ids('sentences', 40) },
  dialogue: { round: 1, pos: 6, done: [0, 1, 2, 3, 4, 5] },
  passage: { round: 1, pos: passages[3].id, done: passages.slice(0, 3).map((x) => x.id) },
  cards,
  quiz: { 'words:0': { best: 9, total: 10 } },
  lastDeck: 'words',
  lastSet: { deck: 'words', set: 0 },
  today: { date: day(0), count: 14 },
  history,
  goal: 30,
  prefs: { theme: 'light', fontScale: 1, setSize: 50, speechRate: 0.9, autoSpeak: false },
  favorites: ids('words', 2).map((id) => `words:${id}`),
  streak: 12,
  lastStudyDate: day(0),
  studyDays: 31,
};
fs.writeFileSync(path.join(__dirname, 'seed.json'), JSON.stringify(seed));
console.log('seed.json');
