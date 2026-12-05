import { ComponentRef, useRef } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bar, Btn, IconButton } from '../components/Bits';
import { Txt } from '../components/Txt';
import { deckMeta } from '../data/decks';
import { LEVEL_LABEL, passages } from '../data/passages';
import { Progress } from '../progress';
import { colors, createStyles } from '../theme';

type Props = {
  progress: Progress;
  onOpen: (id: string) => void;
  onBack: () => void;
};

// 짧은글 한 편마다 카드 하나(두 열): 대화문 목록과 같은 모양
export function PassageListScreen({ progress, onOpen, onBack }: Props) {
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const meta = deckMeta('passage');
  const { round, pos } = progress.passage;
  const done = new Set(progress.passage.done);

  // 이어서 할 편의 카드가 보이는 위치에서 시작한다
  const scrolled = useRef(false);
  const onCurrentLayout = (y: number) => {
    if (scrolled.current) return;
    scrolled.current = true;
    scroll.current?.scrollTo({ y: Math.max(0, y - 8), animated: false });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 20) }]}>
      <View style={styles.header}>
        <IconButton label="덱 목록으로" onPress={onBack} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size={16} weight={600}>
            {meta.name}
          </Txt>
          <Txt size={12} color={colors.muted}>
            {`${round}회독 · ${passages.length}편`}
          </Txt>
        </View>
        <Txt size={15} weight={600} tabular>
          {`${done.size} / ${passages.length}`}
        </Txt>
      </View>
      <Bar pct={(done.size / passages.length) * 100} color={meta.color} track={colors.border} height={6} />

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        {passages.map((p, i) => {
          const finished = done.has(p.id);
          const current = p.id === pos;
          const state = finished ? '완료' : current ? '이어서' : '미완료';
          return (
            <View
              key={p.id}
              onLayout={current ? (e) => onCurrentLayout(e.nativeEvent.layout.y) : undefined}
              style={[
                styles.card,
                finished && { backgroundColor: meta.soft, borderColor: meta.soft },
                current && { borderColor: meta.color, borderWidth: 2 },
              ]}
            >
              <View style={{ gap: 4 }}>
                <View style={styles.top}>
                  <Txt size={28} weight={700} color={finished ? meta.deep : colors.ink} tabular style={{ letterSpacing: -0.9 }}>
                    {String(i + 1)}
                  </Txt>
                  {state !== '미완료' && (
                    <Txt size={12} weight={500} color={colors.muted}>
                      {state}
                    </Txt>
                  )}
                </View>
                <Txt size={15} weight={600} numberOfLines={2}>
                  {p.title}
                </Txt>
              </View>
              <Txt size={12} color={colors.muted} numberOfLines={1}>
                {`${LEVEL_LABEL[p.level]} · ${p.sentences.length}문장`}
              </Txt>
              <Btn label="듣기" accessibilityLabel={`${i + 1}편 ${p.title} 듣기, ${state}`} primary accent={colors.ink} height={38} size={15} onPress={() => onOpen(p.id)} style={{ borderWidth: 0 }} />
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = createStyles(() => ({
  root: { flex: 1, paddingHorizontal: 20, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  // 두 열로 놓는다. 같은 줄의 카드는 높이가 같아진다
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  card: {
    width: '48%',
    minHeight: 156,
    justifyContent: 'space-between',
    gap: 8,
    padding: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 22,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 6 },
}));
