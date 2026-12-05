import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bar, Btn } from '../components/Bits';
import { BottomNav, Tab } from '../components/BottomNav';
import { ArrowRightIcon, FlameIcon } from '../components/Icons';
import { Txt } from '../components/Txt';
import { DeckId, DeckMeta, cardDecks, deckMeta, decks } from '../data/decks';
import { dialogues } from '../data/dialogues';
import { passages } from '../data/passages';
import { Progress, SetRef, dueIds, roundState, todayCount, visibleStreak } from '../progress';
import { colors, createStyles } from '../theme';

// 아직 아무것도 공부하지 않은 새 사용자인지
const isFresh = (p: Progress) =>
  Object.keys(p.sets).length === 0 && p.dialogue.done.length === 0 && p.passage.done.length === 0 && Object.keys(p.cards).length === 0 && p.streak === 0;

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const dateLabel = (d = new Date()) => `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEKDAYS[d.getDay()]}요일`;

const withCommas = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// 홈의 '이어서' 버튼: 마지막으로 공부한 대화문이나 세트
const continueOf = (p: Progress): { label: string; set: SetRef | null; deck: DeckId } => {
  if (p.lastDeck === 'dialogue') return { label: `대화문 ${p.dialogue.round}회독 이어서`, set: null, deck: 'dialogue' };
  if (p.lastDeck === 'passage') return { label: `짧은글 ${p.passage.round}회독 이어서`, set: null, deck: 'passage' };
  const name = deckMeta(p.lastDeck).name;
  if (p.lastSet?.deck === p.lastDeck) {
    const round = roundState(p, p.lastSet).round;
    return { label: `${name} ${p.lastSet.set + 1}세트 ${round}회독 이어서`, set: p.lastSet, deck: p.lastDeck };
  }
  return { label: `${name} 공부 시작`, set: null, deck: p.lastDeck };
};

export const deckStats = (p: Progress, d: DeckMeta) => {
  if (d.id === 'dialogue') {
    const total = dialogues.length;
    return { pct: (p.dialogue.done.length / total) * 100, progress: `${p.dialogue.done.length} / ${total}편` };
  }
  if (d.id === 'passage') {
    const total = passages.length;
    return { pct: (p.passage.done.length / total) * 100, progress: `${p.passage.done.length} / ${total}편` };
  }
  const total = cardDecks[d.id].length;
  const done = p.mastered[d.id].length;
  return { pct: (done / total) * 100, progress: `${withCommas(done)} / ${withCommas(total)}장` };
};

type Props = {
  progress: Progress;
  onReview: (id: DeckId) => void;
  onOpenDeck: (id: DeckId) => void;
  onOpenSet: (s: SetRef) => void;
  onNavigate: (t: Tab) => void;
};

export function HomeScreen({ progress, onReview, onOpenDeck, onOpenSet, onNavigate }: Props) {
  const insets = useSafeAreaInsets();
  const seen = todayCount(progress);
  const goal = progress.goal;
  const left = Math.max(0, goal - seen);
  const next = continueOf(progress);

  return (
    <View style={styles.root}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 16 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={{ gap: 4 }}>
            <Txt size={13} weight={500} color={colors.muted}>
              {dateLabel()}
            </Txt>
            <Txt size={28} weight={700} style={styles.tight}>
              오늘의 회독
            </Txt>
          </View>
          <View style={styles.streak}>
            <FlameIcon />
            <Txt size={13} weight={600}>
              {`${visibleStreak(progress)}일 연속`}
            </Txt>
          </View>
        </View>

        {isFresh(progress) && (
          <View style={styles.welcome}>
            <Txt size={17} weight={700}>
              처음이세요? 이렇게 시작해 보세요
            </Txt>
            <Txt size={14} color={colors.muted} lineHeight={1.55}>
              {'① 영단어 1세트를 열어요.\n② 카드를 탭해서 뜻과 예문을 보고, 아는 카드는 "알아요", 헷갈리면 "다시 볼래요"를 눌러요.\n③ 한 바퀴가 끝나면 모르는 카드만 다음 회독에 다시 나와요.\n④ 잊을 때쯤 홈의 "오늘의 복습"에 카드가 다시 나와요.'}
            </Txt>
            <Btn label="영단어 1세트 시작하기" primary accent={colors.accent} height={38} size={15} onPress={() => onOpenSet({ deck: 'words', set: 0 })} style={{ borderWidth: 0 }} />
          </View>
        )}

        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={{ gap: 4 }}>
              <Txt size={13} color={colors.heroSub}>
                오늘 본 카드
              </Txt>
              <Txt size={34} weight={700} color={colors.onHero} style={styles.tight} tabular>
                {String(seen)}
                <Txt size={18} weight={500} color={colors.heroFaint}>
                  {` / ${goal}`}
                </Txt>
              </Txt>
            </View>
            <Txt size={13} color={colors.heroSub}>
              {left > 0 ? `목표까지 ${left}장` : '오늘 목표 달성!'}
            </Txt>
          </View>
          <Bar pct={(seen / goal) * 100} color={colors.accent} track="rgba(255,255,255,0.14)" height={6} />
          <Pressable
            accessibilityRole="button"
            onPress={() => (next.set ? onOpenSet(next.set) : onOpenDeck(next.deck))}
            style={({ pressed }) => [styles.heroBtn, pressed && { opacity: 0.85 }]}
          >
            <Txt size={15} weight={600} color={colors.onHero}>
              {next.label}
            </Txt>
            <ArrowRightIcon />
          </Pressable>
        </View>

        {/* 처음에는 복습할 카드가 없으니 안내만 보여 준다 */}
        {!isFresh(progress) && <ReviewSection progress={progress} onReview={onReview} />}
      </ScrollView>

      <BottomNav active="home" onNavigate={onNavigate} />
    </View>
  );
}

const CARD_GAP = 12;

// 복습 카드: 영단어·구동사·문장은 오늘 복습할 장수, 대화문·짧은글은 다음 편
const reviewOf = (p: Progress, d: DeckMeta): { big: string; unit: string; note: string; active: boolean } => {
  if (d.id === 'dialogue') {
    return { big: String(p.dialogue.pos + 1), unit: `/ ${dialogues.length}편`, note: '다음 대화문 이어서', active: true };
  }
  if (d.id === 'passage') {
    const index = passages.findIndex((x) => x.id === p.passage.pos);
    return { big: String(index + 1), unit: `/ ${passages.length}편`, note: '다음 짧은글 이어서', active: true };
  }
  const n = dueIds(p, d.id).length;
  return n > 0
    ? { big: String(n), unit: '장', note: '오늘 복습할 카드', active: true }
    : { big: '0', unit: '장', note: '오늘 복습 끝', active: false };
};

// 덱마다 복습 카드 하나. 두 개씩 놓고 남는 하나는 전체 폭. 글자가 커지면 카드가 늘어나고 화면은 스크롤된다
function ReviewSection({
  progress,
  onReview,
}: {
  progress: Progress;
  onReview: (id: DeckId) => void;
}) {
  const rows: DeckMeta[][] = [];
  for (let i = 0; i < decks.length; i += 2) rows.push(decks.slice(i, i + 2));

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.sectionHead}>
        <Txt size={17} weight={600}>
          오늘의 복습
        </Txt>
        <Txt size={13} color={colors.muted}>
          탭해서 바로 시작
        </Txt>
      </View>
      <View style={{ gap: CARD_GAP }}>
        {rows.map((row, i) => (
            <View key={i} style={styles.row}>
              {row.map((d) => {
                const r = reviewOf(progress, d);
                return (
                  <Pressable
                    key={d.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${d.name} 복습`}
                    onPress={() => onReview(d.id)}
                    style={({ pressed }) => [styles.deck, !r.active && { opacity: 0.6 }, pressed && { opacity: 0.85 }]}
                  >
                    <View style={styles.deckTop}>
                      <View style={[styles.mono, { backgroundColor: d.soft }]}>
                        <Txt size={11} weight={700} color={d.deep}>
                          {d.mono}
                        </Txt>
                      </View>
                      <Txt size={16} weight={600} numberOfLines={1} style={{ flex: 1 }}>
                        {d.name}
                      </Txt>
                    </View>
                    <View style={{ gap: 2 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                        <Txt size={30} weight={700} color={r.active ? d.deep : colors.muted} tabular style={styles.tight}>
                          {r.big}
                        </Txt>
                        <Txt size={13} weight={500} color={colors.muted}>
                          {r.unit}
                        </Txt>
                      </View>
                      <Txt size={12} color={colors.muted} numberOfLines={1}>
                        {r.note}
                      </Txt>
                    </View>
                  </Pressable>
                );
              })}
            </View>
        ))}
      </View>
    </View>
  );
}

const styles = createStyles(() => ({
  root: { flex: 1 },
  // 화면이 작거나 글자가 크면 스크롤된다 (넉넉하면 스크롤 없이 한 화면)
  scroll: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 20, gap: 22 },
  tight: { letterSpacing: -0.56 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  welcome: { gap: 10, padding: 18, borderRadius: 22, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  hero: { backgroundColor: colors.heroBg, borderRadius: 24, padding: 20, gap: 16 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  heroBtn: {
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  row: { flexDirection: 'row', gap: 12 },
  deck: {
    flex: 1,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    padding: 14,
    minHeight: 124,
    gap: 10,
    justifyContent: 'space-between',
  },
  deckTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  mono: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  monoSmall: { width: 30, height: 30, borderRadius: 10 },
  deckBottom: { gap: 6, marginTop: 'auto' },
}));
