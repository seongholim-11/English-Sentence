import { useKeepAwake } from 'expo-keep-awake';
import { ComponentRef, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Btn, IconButton } from '../components/Bits';
import { SpeakerIcon } from '../components/Icons';
import { Txt } from '../components/Txt';
import { LEVEL_LABEL, Passage, Sentence } from '../data/passages';
import { speak, stopSpeech } from '../speech';
import { colors, createStyles } from '../theme';
import { HIDE_OPTIONS, HideMode } from './DialogueScreen';

// 짧은글은 영어·한국어를 둘 다 가리고 듣기부터 시작할 수 있다 (기본값)
export type PassageHideMode = HideMode | 'all';

const OPTIONS: { id: PassageHideMode; label: string; short: string }[] = [{ id: 'all', label: '모두 가리기', short: '모두 가림' }, ...HIDE_OPTIONS];

// 전체 듣기의 문장 사이, 따라 읽기의 쉼(읽은 시간 대비 배율과 범위), 한 문장의 제한 시간
const GAP_MS = 400;
const FOLLOW_RATIO = 1.2;
const FOLLOW_MIN_MS = 1500;
const FOLLOW_MAX_MS = 15000;
const SENTENCE_MAX_MS = 20000;

type Mode = 'all' | 'follow';

type Props = {
  passage: Passage;
  index: number;
  count: number;
  round: number;
  hide: PassageHideMode;
  shown: Record<number, boolean>;
  onHide: (mode: PassageHideMode) => void;
  onToggleLine: (i: number) => void;
  onReset: () => void;
  onDone: () => void;
  onBack: () => void;
  rate: number;
};

// 소리가 흐르는 동안에만 화면을 켜 둔다
function KeepAwake() {
  // 웹은 화면 잠금 방지를 못 켠 상태에서 끄면 오류를 내므로 해제 경고는 무시한다
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  return null;
}

export function PassageScreen(props: Props) {
  const { passage, index, count, round, hide, shown, onHide, onToggleLine, onReset, onDone, onBack, rate } = props;
  const insets = useSafeAreaInsets();
  // 가리기 버튼이 네 개라 폰 폭에서는 짧은 문구를 써야 한 줄에 담긴다
  const compact = useWindowDimensions().width < 420;

  const [mode, setMode] = useState<Mode | null>(null);
  const [current, setCurrent] = useState(0);
  // 따라 읽기에서 학습자가 읽을 차례인지
  const [pausing, setPausing] = useState(false);
  // run이 바뀌면 이전에 예약한 재생·쉼은 모두 버린다
  const run = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const ys = useRef<Record<number, number>>({});

  const schedule = (fn: () => void, ms: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(fn, ms);
  };

  const stopMode = () => {
    run.current++;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setMode(null);
    setPausing(false);
  };

  const stopAll = () => {
    stopMode();
    stopSpeech();
  };

  const playFrom = (i: number, m: Mode, id: number) => {
    if (id !== run.current) return;
    if (i >= passage.sentences.length) {
      stopMode();
      return;
    }
    setCurrent(i);
    setPausing(false);
    // 전화 등으로 소리가 끊겨 끝나지 않으면 모드를 멈춘다
    schedule(stopAll, SENTENCE_MAX_MS);
    scroll.current?.scrollTo({ y: Math.max(0, (ys.current[i] ?? 0) - 40), animated: true });
    speak(passage.sentences[i].en, rate, 'main', (durationMs) => {
      if (id !== run.current) return;
      const next = () => playFrom(i + 1, m, id);
      if (m === 'all') return schedule(next, GAP_MS);
      setPausing(true);
      schedule(next, Math.min(FOLLOW_MAX_MS, Math.max(FOLLOW_MIN_MS, durationMs * FOLLOW_RATIO)));
    });
  };

  // 켜진 모드를 다시 누르면 멈추고, 다른 모드를 누르면 처음부터 새로 시작한다
  const toggleMode = (m: Mode) => {
    const same = mode === m;
    stopAll();
    if (same) return;
    setMode(m);
    playFrom(0, m, run.current);
  };

  const tap = (i: number) => {
    if (mode) stopAll();
    // 누른 뒤에 영어가 보이는 상태라면 발음도 들려준다 (대화문과 같은 규칙)
    if (!shown[i] || hide === 'ko' || hide === 'none') speak(passage.sentences[i].en, rate);
    onToggleLine(i);
  };

  // 다른 편으로 넘어가거나 화면을 나가면 읽기를 멈춘다
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    ys.current = {};
    return () => stopMode();
  }, [passage.id]);

  // 앱이 백그라운드로 가면 멈춘다 (제어 센터 같은 잠깐의 inactive는 그대로 둔다)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => state === 'background' && stopAll());
    return () => sub.remove();
  }, []);

  const total = passage.sentences.length;

  // 화면을 바꾸기 전에 예약한 쉼을 먼저 지운다 (정리 효과보다 타이머가 먼저 터지지 않게)
  const leave = (go: () => void) => {
    stopAll();
    go();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 30) }]}>
      {mode && <KeepAwake />}
      <View style={styles.header}>
        <IconButton label="짧은글 목록으로" onPress={() => leave(onBack)} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size={16} weight={600}>
            {passage.title}
          </Txt>
          <Txt size={12} color={colors.muted}>
            {`${LEVEL_LABEL[passage.level]} · ${round}회독 · ${total}문장`}
          </Txt>
        </View>
        <Txt size={15} weight={600} tabular>
          {`${index + 1} / ${count}`}
        </Txt>
      </View>

      <ScrollView ref={scroll} style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        <View style={styles.paper}>
          {passage.sentences.map((s, i) => (
            <View key={`${passage.id}-${i}`} onLayout={(e) => (ys.current[i] = e.nativeEvent.layout.y)}>
              <Row sentence={s} open={!!shown[i]} hide={hide} active={mode !== null && current === i} pausing={pausing && current === i} onPress={() => tap(i)} />
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.actions}>
        {(['all', 'follow'] as Mode[]).map((m) => {
          const on = mode === m;
          const label = m === 'all' ? '전체 듣기' : '따라 읽기';
          return (
            <Pressable
              key={m}
              accessibilityRole="button"
              accessibilityLabel={on ? `${label} 멈추기, ${total}문장 중 ${current + 1}번째` : label}
              onPress={() => toggleMode(m)}
              style={({ pressed }) => [styles.play, on && styles.playOn, pressed && { opacity: 0.85 }]}
            >
              <SpeakerIcon size={18} color={on ? '#FFFFFF' : colors.accent} />
              <Txt size={14} weight={600} color={on ? '#FFFFFF' : colors.ink}>
                {on ? `멈추기 · ${current + 1} / ${total}` : label}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      <View accessibilityRole="radiogroup" accessibilityLabel="가리기 방식" style={styles.segment}>
        {OPTIONS.map((o) => {
          const on = o.id === hide;
          return (
            <Pressable key={o.id} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => onHide(o.id)} style={[styles.segBtn, on && styles.segOn]}>
              <Txt size={13} weight={600} color={on ? colors.ink : colors.muted} numberOfLines={2} style={{ textAlign: 'center' }}>
                {compact ? o.short : o.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.actions}>
        <Btn label="다시 가리기" height={42} size={15} onPress={onReset} style={{ flex: 1 }} />
        <Btn label="다 외웠어요" height={42} size={15} primary onPress={() => leave(onDone)} style={{ flex: 1, borderWidth: 0 }} />
      </View>
    </View>
  );
}

function Row({ sentence, open, hide, active, pausing, onPress }: { sentence: Sentence; open: boolean; hide: PassageHideMode; active: boolean; pausing: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} style={[styles.row, active && styles.rowActive]}>
      {open || hide === 'ko' || hide === 'none' ? (
        <Txt size={16} weight={500} lineHeight={1.45}>
          {sentence.en}
        </Txt>
      ) : (
        <Hidden label="영어 문장 · 탭해서 보기" />
      )}
      {open || hide === 'en' || hide === 'none' ? (
        <Txt size={13} lineHeight={1.45} color={colors.muted}>
          {sentence.ko}
        </Txt>
      ) : (
        <Hidden label="한국어 · 탭해서 보기" />
      )}
      {pausing && (
        <Txt size={12} weight={700} color={colors.accent}>
          따라 읽어 보세요
        </Txt>
      )}
    </Pressable>
  );
}

function Hidden({ label }: { label: string }) {
  return (
    <View style={styles.hidden}>
      <Txt size={13} lineHeight={1.4} color={colors.muted}>
        {label}
      </Txt>
    </View>
  );
}

const styles = createStyles(() => ({
  root: { flex: 1, paddingHorizontal: 20, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  paper: { padding: 4, borderRadius: 20, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  // 강조 테두리는 안쪽에 그려서 스크롤 영역 가장자리에서 잘리지 않게 한다
  row: { gap: 4, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 16, borderWidth: 2, borderColor: 'transparent' },
  rowActive: { borderColor: colors.accent },
  hidden: {
    alignSelf: 'flex-start',
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    backgroundColor: colors.hiddenBg,
    borderColor: colors.hiddenBorder,
  },
  actions: { flexDirection: 'row', gap: 10 },
  play: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  playOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  segment: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 14, backgroundColor: colors.segment },
  segBtn: { flex: 1, minHeight: 34, paddingVertical: 6, paddingHorizontal: 4, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.white, boxShadow: '0 1px 3px rgba(21,23,28,0.12)' },
}));
