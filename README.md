# 링고루프 — 영어 회독 앱

일상 회화에서 자주 쓰는 영어를 **카드로 외우고, 잊을 때쯤 다시 보고, 짧은 글로 듣고 따라 읽는** iOS 학습 앱입니다.
가입·광고·서버가 없고, 음성까지 앱에 들어 있어 인터넷 없이 동작합니다.

- App Store: "링고루프-영어" (iPhone · iPad, 무료, 12+)
- 개인정보처리방침·지원 페이지: https://seongholim-11.github.io/English-Sentence/ (별도 공개 저장소 [`seongholim-11.github.io`](https://github.com/seongholim-11/seongholim-11.github.io)에서 관리)

## 목차

1. [콘텐츠](#콘텐츠)
2. [사용 방법](#사용-방법)
3. [기술 스택](#기술-스택)
4. [구조와 흐름](#구조와-흐름)
5. [개발](#개발)
6. [음성 만들기](#음성-만들기)
7. [출시](#출시)
8. [출처와 라이선스](#출처와-라이선스)

## 콘텐츠

| 덱 | 내용 | 수 | 학습 방식 |
| --- | --- | --- | --- |
| 영단어 | 영화·드라마 대사 빈도순 회화 단어, 발음기호, 예문 | 2,072장 | 세트 카드 · 퀴즈 · 간격 복습 |
| 구동사 | put off, figure out 같은 구동사와 예문 | 100장 | 세트 카드 · 퀴즈 · 간격 복습 |
| 문장 | 한국어를 보고 영어로 말해 보기 | 500장 | 세트 카드 · 퀴즈 · 간격 복습 |
| 대화문 | 상황별 6줄 대화, 표현 설명 | 50편 | 가리기 · 전체 듣기 · 회독 |
| 짧은글 | 초급·중급·고급 생활 글, 편당 5~8문장 | 30편 | 가리기 · 전체 듣기 · 따라 읽기 · 회독 |

영어 문장 5,418개에는 미리 만든 음성(mp3)이 있습니다.

## 사용 방법

하단 탭은 **홈 · 덱 · 기록 · 설정** 네 개입니다.

### 카드 덱 (영단어 · 구동사 · 문장)

1. **덱** 탭에서 덱을 고르면 세트 카드가 두 열로 나옵니다. 한 세트는 기본 50장이고 설정에서 10·20·30·50·100장으로 바꿀 수 있습니다.
2. **암기**: 카드를 탭해 뜻과 예문을 보고 **알아요 / 다시 볼래요**로 채점합니다. 잘못 누르면 직전 채점을 되돌릴 수 있습니다.
3. 한 바퀴(회독)가 끝나면 **다시 볼 카드만** 다음 회독에 남습니다.
4. **퀴즈**: 세트마다 최대 10문제(뜻 고르기, 빈칸 채우기).
5. 채점 결과로 카드마다 다음 복습일이 1·3·7·14·30일 간격으로 잡히고, 홈의 **오늘의 복습**에 나타납니다. 세트 목록의 **헷갈린 카드 복습**으로 틀린 카드만 다시 볼 수도 있습니다.

### 대화문

말풍선을 탭해 가린 영어·한국어를 확인합니다. **전체 듣기**는 두 목소리로 대화를 읽어 주고, 아래 표현 칩을 누르면 뜻과 예문이 나옵니다. **다 외웠어요**로 다음 편으로 넘어갑니다.

### 짧은글

처음에는 영어와 한국어가 **모두 가려진** 상태로 시작합니다.

- **전체 듣기**: 문장을 0.4초 간격으로 이어서 읽습니다.
- **따라 읽기**: 한 문장을 들려준 뒤, 그 문장 길이의 약 1.2배(1.5~15초) 동안 "따라 읽어 보세요"를 띄우고 기다립니다. 녹음은 하지 않습니다.
- 재생 중에는 화면이 꺼지지 않고, 앱이 백그라운드로 가면 멈춥니다.

### 기록 · 설정

- **기록**: 연속 학습일, 최근 7일 학습량, 누적 통계
- **설정**: 하루 목표, 세트 크기, 발음 속도·자동 재생, 매일 복습 알림, 테마·글자 크기, 백업 내보내기·가져오기, 기록 지우기, 출처·라이선스

## 기술 스택

| 영역 | 사용 |
| --- | --- |
| 앱 | React Native 0.88, Expo SDK 58, TypeScript 6 |
| 화면 전환 | 라이브러리 없이 `App.tsx`의 화면 상태(`Screen` 유니온)로 전환 |
| 저장 | AsyncStorage (`dasibom/progress/v1` 한 곳에 JSON), 불러올 때 필드별 검증 |
| 음성 | `expo-audio`로 내장 mp3 재생, 실패 시 `expo-speech`(기기 음성) |
| 기타 | `expo-notifications`(로컬 알림), `expo-keep-awake`, `expo-store-review`(평점 요청), `react-native-svg`, Space Grotesk · IBM Plex Sans KR |
| 음성 생성(개발 시) | Google Cloud Text-to-Speech (Chirp 3 HD), `gcloud` ADC 인증 |
| 빌드·배포 | EAS Build, EAS Submit, App Store Connect |
| 테스트·점검 | `tsc`, Node `assert` 스크립트, 콘텐츠 점검 스크립트 |

## 구조와 흐름

### 폴더

```
App.tsx                    화면 상태, 뒤로 가기, 테마·글꼴, iPad 가운데 열
src/
  data/                    콘텐츠 (decks · dialogues · passages · expressions · frequency/ · more/)
  screens/                 홈 · 덱 · 세트 · 학습 · 퀴즈 · 대화문 · 짧은글 · 검색 · 기록 · 설정 · 완료
  components/              Txt(글꼴·글자 크기), 버튼, 아이콘, 하단 탭, 알림 배너
  progress.ts              진도 모델, 채점·간격 복습, 저장·불러오기·검증
  passageProgress.ts       짧은글 진도 규칙 (순수 함수, 테스트 대상)
  backup.ts                백업 JSON 만들기·검사 (버전 2)
  speech.ts                음성 재생과 대체
  audio/manifest.ts        문구 → mp3 목록 (자동 생성)
assets/audio/              미리 만든 mp3
scripts/                   음성 생성, 콘텐츠 점검, 테스트
docs/                      스토어 문구, 출시 가이드, 심사 자료, 스크린샷·미리보기, 설계·계획
```

### 화면 흐름

```mermaid
flowchart TD
  Home[홈<br/>오늘의 회독 · 오늘의 복습] -->|이어서| Study
  Home -->|복습 카드| Review[복습]
  Home -->|대화문·짧은글 카드| Dialogue & Passage
  Decks[덱] --> Sets[세트 목록<br/>두 열]
  Decks --> DialogueList[대화문 목록]
  Decks --> PassageList[짧은글 목록]
  Decks --> Search[검색 · 즐겨찾기]
  Sets -->|암기| Study[학습 카드]
  Sets -->|퀴즈| Quiz[퀴즈]
  Sets -->|헷갈린 카드| Review
  Study -->|회독 끝| Done[회독 완료]
  DialogueList --> Dialogue[대화문]
  PassageList --> Passage[짧은글]
  Dialogue -->|다 외웠어요| Dialogue
  Passage -->|다 외웠어요| Passage
  Tabs((하단 탭)) --- Home & Decks & Stats[기록] & Settings[설정]
```

### 학습 기록 흐름

```mermaid
flowchart LR
  UI[화면에서 채점·완료] --> P[useProgress<br/>progress.ts]
  P -->|recordStudy| Day[오늘 학습량 · 연속 학습일 · 기록]
  P -->|graded| SRS[카드별 상자 0~5<br/>다음 복습일]
  P -->|completePassage| PS[passageProgress.ts<br/>편 id 기준 진도]
  P -->|JSON 저장| AS[(AsyncStorage)]
  AS -->|앱 시작| S[sanitize<br/>필드별 검증·기본값]
  S --> P
  P <-->|내보내기·가져오기| B[backup.ts]
```

- 저장본이 깨졌으면 원본을 `.corrupt` 키에 따로 보관한 뒤 새로 시작하고 안내합니다.
- 짧은글 진도는 순번이 아니라 **편 id**로 저장해, 글을 추가하거나 순서를 바꿔도 기록이 어긋나지 않습니다.
- 백업 버전은 2입니다. 새 앱은 버전 1 백업을 그대로 읽고, 이전 앱(1.0.x)은 버전 2 백업을 거절하며 업데이트를 안내합니다.

### 음성 흐름

```mermaid
flowchart LR
  Data[src/data 문구] --> Gen[npm run audio<br/>Google TTS]
  Gen --> MP3[assets/audio/*.mp3]
  Gen --> Man[src/audio/manifest.ts]
  Man --> Speak[speak]
  Speak -->|파일 있음| Player[expo-audio]
  Speak -->|없음·실패| TTS[expo-speech]
  Player -->|끝·재생 길이| Next[다음 문장 · 따라 읽기 쉼]
```

## 개발

```bash
npm install
npm run web          # 브라우저에서 보기 (http://localhost:8081)
npm start            # Expo 개발 서버
npm run typecheck    # 타입 검사
npm test             # 진도·백업 호환 테스트
node scripts/check-passages.cjs   # 짧은글 분량·중복·음성 점검 (--no-audio: 음성 제외)
```

콘텐츠는 `src/data/`에 TypeScript로 들어 있습니다.

- 카드: `decks.ts`, `frequency/part1~4.ts`(`[단어, 품사, 발음기호, 뜻, 예문, 예문 해석]`), `more/`
- 대화문: `dialogues.ts`, `more/dialogues.ts`, 표현 설명은 `expressions.ts`
- 짧은글: `passages.ts` — **id는 학습 기록의 기준이라 한 번 정하면 바꾸지 않습니다.**

콘텐츠를 바꾸면 음성을 다시 만들고(`npm run audio`), 스토어 문구의 수량과 연령 등급 근거(`docs/store-listing.md`)도 확인합니다.

## 음성 만들기

개발 PC에서만 실행합니다. 앱은 실행 중에 서버를 부르지 않습니다.

1. `.env.example`을 복사해 `.env`를 만들고 `GOOGLE_CLOUD_PROJECT`를 채웁니다 (`EXPO_PUBLIC_`을 붙이지 않습니다).
2. `gcloud auth application-default login`
3. `npm run audio -- --dry-run`으로 새로 만들 문구 수와 글자 수(비용)를 확인합니다.
4. `npm run audio` — 없는 것만 만들고 `src/audio/manifest.ts`를 다시 씁니다. 중간에 멈춰도 이어서 할 수 있습니다.

목소리: 기본 `en-US-Chirp3-HD-Aoede`, 대화문의 "나"는 `en-US-Chirp3-HD-Charon`. 이미 만든 파일과 목소리 설정이 다르면 스크립트가 멈춥니다.

## 출시

```powershell
eas.cmd build --platform ios --profile production   # 빌드 번호는 EAS가 자동으로 올림
eas.cmd submit --platform ios --latest              # App Store Connect 업로드
```

- 버전은 `app.json`의 `version`에서 올립니다.
- 스토어 문구: `docs/store-listing.md`, 심사 메모: `docs/app-review-notes.md`, 순서와 점검표: `docs/release-guide.md`
- 스크린샷: `docs/store-previews/`(iPhone 6.9인치·iPad 13인치 각 9장). 만드는 방법은 `docs/store-listing.md`의 "스크린샷"
- 설계와 구현 계획: `docs/superpowers/`

## 출처와 라이선스

- 영단어 선정: [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (OpenSubtitles, CC BY-SA 4.0) — 변경본인 `src/data/frequency/`의 단어 순위·구성은 같은 조건으로 공유합니다.
- 발음기호: [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict) (BSD 방식 라이선스)
- 글꼴: Space Grotesk, IBM Plex Sans KR (SIL Open Font License)
- 예문·대화문·짧은글·한국어 해석은 직접 작성했습니다.

전문과 자세한 내용은 [`NOTICES.md`](NOTICES.md)와 앱의 설정 > 출처·라이선스에 있습니다.
