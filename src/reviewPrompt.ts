// 앱스토어 평점 요청. Apple 기본 창만 쓴다 (직접 만든 "마음에 드세요?" 창은 가이드라인 5.6.1 위반).
// 공부한 날이 3일 이상인 사용자에게, 성취한 순간(회독 완료, 대화문·짧은글 완료)에 120일에 한 번 요청한다.
// 요청 날짜는 학습 기록과 따로 저장해서 백업·복원·기록 지우기와 섞이지 않게 한다.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';

export const REVIEW_MIN_DAYS = 3;
export const REVIEW_GAP_DAYS = 120;
export const REVIEW_DELAY_MS = 1000;

const KEY = 'dasibom/review-ask/v1';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const utcDay = (d: string) => {
  const [y, m, day] = d.split('-').map(Number);
  return Date.UTC(y, m - 1, day) / 86400000;
};

const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// 요청해도 되는지. lastAsk가 날짜 형식이 아니면 요청한 적 없는 것으로 본다
export const shouldAskReview = (studyDays: number, lastAsk: string | null, today: string): boolean => {
  if (studyDays < REVIEW_MIN_DAYS) return false;
  if (!lastAsk || !DATE_RE.test(lastAsk)) return true;
  return utcDay(today) - utcDay(lastAsk) >= REVIEW_GAP_DAYS;
};

// 조건이 맞으면 평점 창을 요청하고 날짜를 남긴다. 창이 실제로 떴는지는 iOS가 알려 주지 않는다.
// 웹·지원하지 않는 기기에서는 아무 일도 하지 않고, 어떤 오류도 학습을 막지 않게 삼킨다
export async function maybeAskReview(studyDays: number): Promise<void> {
  try {
    const today = todayKey();
    if (!shouldAskReview(studyDays, await AsyncStorage.getItem(KEY), today)) return;
    if (!(await StoreReview.isAvailableAsync()) || !(await StoreReview.hasAction())) return;
    await AsyncStorage.setItem(KEY, today);
    await StoreReview.requestReview();
  } catch {
    // 다음 성취 때 다시 시도한다
  }
}
