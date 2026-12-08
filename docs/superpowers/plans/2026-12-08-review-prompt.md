# 평점 요청 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax. 이 계획은 영어 앱 기준이고, 일본어 앱은 맨 아래 "일본어 앱에 적용"의 차이만 바꿔 같은 순서로 진행한다.

**Goal:** 공부한 날 3일 이상인 사용자에게 성취한 순간 1초 뒤 Apple 기본 평점 창을 요청한다 (120일에 한 번).

**Architecture:** 판단 규칙은 React Native를 부르지 않는 순수 함수(`shouldAskReview`)로 두고 테스트한다. 요청·저장은 같은 파일의 `maybeAskReview`가 맡는다. `App.tsx`는 성취 동작에서 "다음 화면에서 요청" 표시만 남기고, 화면이 바뀐 뒤 1초 타이머를 건다.

**Tech Stack:** Expo 58, `expo-store-review`, AsyncStorage, Node `assert`

**Spec:** `docs/superpowers/specs/2026-12-08-review-prompt-design.md`

## Global Constraints

- 기준 `studyDays >= 3`, 간격 120일, 지연 1000ms
- Apple 기본 창만 사용. 직접 만든 사전 질문 창 금지
- 요청 날짜는 진도(`progress`)와 별도 AsyncStorage 키에 `YYYY-MM-DD`로 저장
- 버전 1.2.0, 작업 브랜치 `feature/review-prompt`

## Review Focus

- 웹(`npm run web`)에서 성취 동작 → 오류 없이 아무 일도 없음 (Task 2 확인)
- 성취 직후 1초 안에 뒤로 가기 → 요청하지 않음 (Task 2)
- 같은 날 연속 성취 → 두 번째부터 요청하지 않음 (Task 1 테스트)
- 저장된 날짜가 깨진 값 → 요청한 적 없는 것으로 봄 (Task 1 테스트)
- 기록 지우기·백업 복원 → 평점 요청 기록은 그대로 (설계상 별도 키, 확인만)

---

### Task 1: 판단 규칙과 요청 모듈

**Files:** Create `src/reviewPrompt.ts`; Modify `scripts/test-progress.cjs`, `package.json`

**Interfaces — Produces:**
- `REVIEW_MIN_DAYS = 3`, `REVIEW_GAP_DAYS = 120`, `REVIEW_DELAY_MS = 1000`
- `shouldAskReview(studyDays: number, lastAsk: string | null, today: string): boolean` — 순수 함수. `lastAsk`가 `YYYY-MM-DD` 형식이 아니면 요청한 적 없는 것으로 본다. 날짜 차이는 달력 일수(시간대 영향 없이 `Date.UTC`로 계산).
- `maybeAskReview(studyDays: number): Promise<void>` — 저장 키를 읽고 `shouldAskReview`가 true이며 `StoreReview.isAvailableAsync()`와 `StoreReview.hasAction()`이 true일 때만 `requestReview()`를 부르고 오늘 날짜를 저장한다. 모든 오류는 삼킨다.
- 저장 키: `dasibom/review-ask/v1`

- [ ] `npx expo install expo-store-review`
- [ ] 테스트 추가 (`scripts/test-progress.cjs`에 `loadTs('src/reviewPrompt.ts')`):
  - `shouldAskReview(2, null, '2026-12-08') === false`
  - `shouldAskReview(3, null, '2026-12-08') === true`
  - `shouldAskReview(10, '2026-12-08', '2026-12-08') === false` (같은 날)
  - `shouldAskReview(10, '2026-08-11', '2026-12-08') === false` (119일)
  - `shouldAskReview(10, '2026-08-10', '2026-12-08') === true` (120일)
  - `shouldAskReview(10, 'garbage', '2026-12-08') === true`
- [ ] `npm test` 실패 확인 → 구현 → 통과, `npm run typecheck`
- [ ] Commit

### Task 2: 성취한 순간에 연결

**Files:** Modify `App.tsx`

**Interfaces — Consumes:** `maybeAskReview`, `REVIEW_DELAY_MS`

- [ ] `const reviewNext = useRef(false)`. 아래 세 곳에서 `setScreen`/`goHome` 직전에 `reviewNext.current = true`:
  - `onMark`에서 `result`가 있을 때 (회독 완료 → `done`)
  - `onDialogueDone` (다음 편·홈 둘 다)
  - `onPassageDone` (다음 편·홈 둘 다)
- [ ] `useEffect(..., [screen])`: `reviewNext.current`이면 false로 돌리고 `setTimeout(() => maybeAskReview(ref.studyDays), REVIEW_DELAY_MS)`. cleanup에서 `clearTimeout` → 1초 안에 화면이 바뀌면 취소. `studyDays`는 타이머 시점의 최신 값을 쓰도록 ref로 읽는다.
- [ ] `npm run typecheck`, `npm test`
- [ ] 웹에서 세트 회독 완료·대화문·짧은글 '다 외웠어요'를 해 보고 콘솔 오류가 없는지 확인
- [ ] Commit

### Task 3: 버전·문서

**Files:** Modify `app.json`, `package.json`, `docs/store-listing.md`, `docs/release-guide.md`, `README.md`

- [ ] 버전 1.2.0
- [ ] "이 버전의 새로운 기능 (1.2.0)": 눈에 띄는 변경이 없으므로 "안정성과 사용성을 개선했어요." 정도로 쓴다 (평점 요청을 새 기능으로 광고하지 않음)
- [ ] release-guide 1.2.0 순서: 지원 URL을 `https://seongholim-11.github.io/English-Sentence/support/`로 변경 → 제출 → 승인 후 `gh repo edit seongholim-11/English-Sentence --visibility private --accept-visibility-change-consequences`
- [ ] 실기기 확인 방법 기록: TestFlight에서는 창이 뜨지 않음. 개발 빌드(`eas build --profile development`)에서는 매번 뜨되 제출되지 않음
- [ ] README 기술 스택 표에 `expo-store-review` 추가
- [ ] Commit, `main`에 병합

## 일본어 앱(Japanese-Sentence)에 적용

같은 순서(Task 1→3)로 진행하고, 아래만 다르다.

| 항목 | 영어 앱 | 일본어 앱 |
| --- | --- | --- |
| 저장 키 | `dasibom/review-ask/v1` | `lingoloop-ja/review-ask/v1` (기존 `lingoloop-ja/progress/v1` 접두사를 따름) |
| 테스트 위치 | `scripts/test-progress.cjs`, `npm test` | `scripts/check-app.cjs`(또는 그 안의 테스트 묶음)에 같은 6개 단언 추가, `npm run test:scripts`. TS 로더는 `scripts/lib/ts-loader.cjs` |
| 추가 점검 | — | `npm run validate`도 통과 확인 |
| 지원 URL·비공개 전환 | 1.2.0에서 함께 처리 | 일본어 앱의 지원 URL·저장소 공개 여부를 먼저 확인하고 해당 시에만 처리 |

`src/reviewPrompt.ts`는 저장 키 한 줄만 바꿔 그대로 복사한다. `App.tsx`의 연결 지점 이름(`onMark`, `onDialogueDone`, `onPassageDone`, `goHome`)은 두 앱이 같다.

## 출시 (두 앱 공통, 사용자 확인 후)

`eas build --platform ios --profile production` → `eas submit --platform ios --latest` → App Store Connect 1.2.0 생성·빌드 선택 → 제출.
