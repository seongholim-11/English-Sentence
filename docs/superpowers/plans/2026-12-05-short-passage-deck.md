# 짧은글 덱 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** 듣기·따라 읽기용 '짧은글' 덱(30편)을 추가하고 1.1.0 배포를 준비한다.

**Architecture:** 데이터는 `src/data/passages.ts`, 진도 규칙은 React Native를 안 부르는 순수 모듈 `src/passageProgress.ts`, 화면은 목록·읽기 두 개를 새로 만든다. 음성은 기존 `speak()`와 생성 스크립트를 쓴다.

**Tech Stack:** Expo 58, React Native, expo-audio, expo-keep-awake, Node `assert` 스크립트 테스트

**Spec:** `docs/superpowers/specs/2026-12-05-short-passage-deck-design.md`

## Global Constraints

- 30편: `beginner`·`intermediate`·`advanced`(표시 초급·중급·고급) 각 10편, 편당 5~8문장, 문장당 6~18단어
- 덱 id `passage`, 이름 `짧은글`, 보조 표기 `Passages`, 버전 `1.1.0`, 백업 버전 `2`
- 문장 사이 400ms, 따라 읽기 쉼 = 재생 시간 × 1.2 (1500~15000ms), 한 문장 제한 20000ms
- 음성 생성(`npm run audio`)은 사용자의 글 확인과 승인 전에는 실행하지 않는다
- 작업 브랜치 `feature/short-passages`

## Review Focus

- 필드 없는 1.0.1 저장본 → 기존 기록 유지, `passage` 기본값 (Task 2 테스트)
- 없는 id의 `pos`/`done` → 크래시 없이 첫 미완료 편 (Task 2 테스트)
- 재생 중 뒤로 가기·'다 외웠어요' → 예약된 쉼이 다음 화면에서 소리를 내지 않음 (Task 3, 웹에서 확인)
- 대기(쉼) 중 문장 탭·다른 모드 버튼 → 이전 흐름 취소 (Task 3, 웹에서 확인)
- 작은 화면 + 글자 1.25배 → 홈·덱·읽기 화면 잘림 없음 (Task 4, 웹에서 확인)

---

### Task 1: 콘텐츠와 점검 스크립트

**Files:** Create `src/data/passages.ts`, `scripts/load-ts.cjs`, `scripts/check-passages.cjs`

**Interfaces — Produces:**
`type Level = 'beginner'|'intermediate'|'advanced'`; `type Passage = { id: string; title: string; level: Level; sentences: { en: string; ko: string }[] }`; `passages: Passage[]`; `LEVEL_LABEL: Record<Level,string>`; `load-ts.cjs`는 `loadTs(relPath)`를 내보낸다.

- [ ] 점검 스크립트 작성: Global Constraints의 수량·길이, id·en 중복, 빈 칸, 난이도 순서, (`--no-audio`가 아니면) `audioFiles.main[en]` 존재
- [ ] 실행해 실패 확인 → 30편 작성 → `node scripts/check-passages.cjs --no-audio` 통과
- [ ] Commit

### Task 2: 진도·덱·백업

**Files:** Create `src/passageProgress.ts`, `scripts/test-progress.cjs`; Modify `src/progress.ts`, `src/backup.ts`, `src/data/decks.ts`, `package.json`

**Interfaces — Produces:**
`type PassageState = { round: number; pos: string; done: string[] }`
`initialPassage(ids: string[]): PassageState`
`sanitizePassage(raw: unknown, ids: string[]): PassageState`
`completePassageState(s: PassageState, id: string, ids: string[]): { state: PassageState; first: boolean; next: string | null }`
`Progress.passage: PassageState`; `useProgress().completePassage(id: string): string | null`

- [ ] 테스트: 필드 없음→기본값, 없는 id 제거, 전부 완료→회독+1, `pos`가 done이면 첫 미완료, 다음 편 순환, 같은 편 재완료 `first=false`, 1.0.1 형태 저장본의 `sanitize`가 기존 필드를 유지, 버전 1 백업 허용·버전 3 거절
- [ ] 실패 확인 → 구현 → `npm test` 통과, `npm run typecheck`
- [ ] Commit

### Task 3: 재생과 화면

**Files:** Modify `src/speech.ts`, `App.tsx`, `package.json`; Create `src/screens/PassageListScreen.tsx`, `src/screens/PassageScreen.tsx`

**Interfaces — Produces:** `speak(text, rate, voice?, onDone?: (durationMs: number) => void)`; 화면 상태 `{ name: 'passages' }`, `{ name: 'passage'; id: string }`

- [ ] `speak`가 파일 길이/재생 속도(내장 음성은 경과 시간)를 넘긴다
- [ ] 목록·읽기 화면(설계의 '화면'·'재생' 절), `useKeepAwake`는 재생 중에만, `AppState` `background`에서 정지
- [ ] `App.tsx` 연결: 덱 열기, 홈 바로 열기, 뒤로 가기, 완료 후 이동
- [ ] `npm run typecheck` → Commit

### Task 4: 홈·덱·설정

**Files:** Modify `DecksScreen.tsx`, `HomeScreen.tsx`, `SettingsScreen.tsx`

- [ ] 진행률·'이어서'·복습 카드·새 사용자 판정, 홈 카드 `minHeight`, 덱 목록 스크롤 가능, 백업 미리보기·발음 속도 문구
- [ ] `npm run typecheck` → 웹에서 Review Focus 확인 → Commit

### Task 5: 음성 스크립트·검수·문서·버전

**Files:** Modify `scripts/generate-audio.cjs`, `app.json`, `package.json`, `README.md`, `docs/store-listing.md`, `docs/app-review-notes.md`, `docs/release-guide.md`

- [ ] `collectItems`에 짧은글 문장(`kind: 'passage'`, `main`) 추가 → `--dry-run`으로 글자 수 기록
- [ ] Codex 교차 검수(읽기 전용) → 지적 반영 → 점검 통과
- [ ] 버전 1.1.0, 문서 갱신, `expo export --platform ios` 성공 확인
- [ ] 새 리뷰어에게 브랜치 전체 검토 → 반영 → Commit

### 사용자 승인 후 (이번 실행에서 하지 않음)

글 확인 → 음성 생성 → `node scripts/check-passages.cjs` 통과 → 스크린샷 → 실기기 확인 → 병합·`eas build`·`eas submit`
