# Phase 0 — 현황 분석

> 작성일: 2026-11-30 · 대상 저장소: `hojin9292/juseon_ras`

## ⚠️ 가장 중요한 발견: 기존 "서울 v3 도시 빌더" 코드가 저장소에 없음

- 분석 시점의 저장소는 `README.md` 한 파일(`# juseon_ras`)만 있는 빈 저장소였다. (`main`, 작업 브랜치 모두 동일)
- 사용자 계정에서 접근 가능한 다른 저장소에서도 `city`, `seoul`, "하수 처리장" 키워드로 도시 빌더 코드를 찾지 못했다.
- **결정:** 작업을 멈추지 않기 위해, 기획서가 전제한 기존 빌더의 핵심 구조(타일 지도·건물 배치·코인 HUD·시간 틱·민원 알림·안내 캐릭터·저장)를 갖춘 **경량 도시 빌더(경제 모드)를 새로 만들고**, 그 위에 마음 도시 모드를 `src/heart/`에 **독립 모듈**로 얹었다.
- 원본 서울 v3 코드가 따로 있다면, 아래 "접점(hook point)" 5곳만 원본 쪽 대응 지점에 연결하면 `src/heart/`를 거의 그대로 옮길 수 있도록 설계했다.

## 1. 기술 스택

| 항목 | 선택 | 이유 |
|---|---|---|
| 프레임워크 | React 18.3 + TypeScript 5.6 (strict) | 교사용 앱 표준 스택 |
| 렌더러 | **Canvas 2D** (`src/game/render.ts`) + 같은 변환을 공유하는 HTML 오버레이 | 외부 3D 라이브러리 없이 dataURL 텍스처를 바로 그릴 수 있음 |
| 상태관리 | 자체 미니 스토어 (`src/game/store.ts`, `useSyncExternalStore`) | zustand와 같은 사용법, 의존성 0 |
| 빌드 | Vite 5.4 | |
| 테스트 | Vitest 2.1 (devDependency, 단위 테스트용) | 기획서 4-4 요구 |
| 런타임 의존성 | `react`, `react-dom` 뿐 | "무거운 라이브러리 추가 금지" 준수 |

## 2. 폴더 구조 (깊이 3)

```
src/
  App.tsx                 메뉴(모드 선택)·화면 라우팅
  main.tsx, styles.css
  game/                   ── 도시 빌더 공통(경제 모드 포함)
    types.ts              GameMode, CityState, Building, BuildingArt
    store.ts              미니 전역 스토어
    gameStore.ts          화면·모드·도시·시간 틱·카메라·토스트·안내
    city.ts               지도 생성, 배치 판정(canBuild/allowedTiles), 지표, 월 틱
    buildings.ts          경제 건물 정의 + 마음 buildType 외형
    render.ts             Canvas 그리기(타일·건물·텍스처·빌보드)
    CityCanvas.tsx        캔버스 + 오버레이(마커·말풍선), 카메라
    EconomyUI.tsx         경제 HUD·건설 툴바·타일 클릭(비용 차감)
    Guide.tsx             안내 캐릭터 말풍선, 민원 토스트
    storage.ts            localStorage 안전 래퍼
  heart/                  ── 마음 도시 모드 (독립 모듈)
    types.ts emotions.ts residents.ts stories.ts storyEngine.ts
    save.ts teacher.ts gallery.ts
    hooks/useHeartStore.ts
    components/ (HeartGame, HeartHud, RoundModal, steps/*, DesignEditor, Diary, Gallery, Ending, Tutorial, HeartStart, TeacherMode, ArtThumb)
    __tests__/storyEngine.test.ts
  ui/Modal.tsx            공통 모달(포커스 트랩, Esc)
```

## 3~10. 조사 항목별 위치

| # | 항목 | 위치 | 비고 |
|---|---|---|---|
| 3 | HUD 컴포넌트·지표 흐름 | `src/game/EconomyUI.tsx` `EconomyHud` ← `computeMetrics(city)` (`city.ts`) | 코인·인구·기간은 `CityState`, 월수입·전력·수도·자연은 건물에서 계산 |
| 4 | 건물 배치 로직 | 정의 `buildings.ts` / 좌표계: 24×14 타일, 타일 1칸 = 48 월드px (`render.ts` `T`) / 판정 `canBuild`, `allowedTiles` (`city.ts`) / 비용 차감 `economyTileClick` (`EconomyUI.tsx`) | 마음 모드는 `placeAt` (`useHeartStore.ts`)에서 같은 판정 재사용 |
| 5 | 텍스처 적용 | `render.ts` `getTexture()`(dataURL→Image 캐시), `drawTextureOn()` | 벽화·쉼터 외벽·안내판 면에 직접 적용. 그 외 건물은 **빌보드** 대체(`drawBillboard`) |
| 6 | 민원 알림 | 트리거 `startTicker()` → `sewageComplaint()` (`gameStore.ts`, `city.ts`), 표시 `Toast` (`Guide.tsx`) | 하수 처리장 3칸 안 주거 → "⚠️ 주의 · 주민 민원 · 하수 처리장" |
| 7 | 캐릭터 말풍선 | `GuideBubble` (`Guide.tsx`), 상태 `gameStore.guide` | 두 모드 공용 |
| 8 | 저장 | 경제: `seoulcity:v3:economy` / 마음: `heartcity:v1:{코드}` + `heartcity:v1:{코드}:city` / 목록 `heartcity-index:v1` / 교사 `heartcity-admin:v1` | 도시는 같은 `CityState` 직렬화 구조 재사용 |
| 9 | 시간 틱 | `startTicker()` (`gameStore.ts`) — `mode === 'economy' && running`일 때만 진행 | heart 모드는 `running:false`, 재생 버튼 자체가 없음 |
| 10 | 재사용 UI | `Modal`, `.btn-primary/secondary/ghost/danger`, `Stat`, `GuideBubble`, `Toast` | |

## 접점(hook point) 5곳 — 원본 빌더로 옮길 때 연결할 곳

1. **HUD 교체 지점** — `App.tsx`에서 `mode === 'heart'`이면 `HeartGame`(내부에 `HeartHud`) 렌더.
2. **배치 콜백** — `gameStore.placing`(중심·반경·buildType) + `CityCanvas`의 `onTileClick` → `placeAt(tile)`.
3. **텍스처 setter** — `Building.art = { tint, texture, target, variant }` → 렌더러가 읽어 그림.
4. **오버레이 레이어** — `CityCanvas`의 `overlays` prop(타일 좌표 기준 React 노드: 마커·말풍선).
5. **카메라 제어** — `focusCamera(tile)`, `setEndingCamera(true)`.

## 기획서와의 충돌·수정 제안 (적용함)

| 기획서 | 현재 구조와의 차이 | 적용한 방식 |
|---|---|---|
| 0-1-2 "기존 경제 모드를 깨뜨리지 말 것" | 기존 코드가 없음 | 경제 모드를 새로 만들고 heart 코드는 `src/heart/`와 `mode==='heart'` 분기에만 둠 |
| 4-3 "S01~S04, S06~S08 기본 열림" vs "S02는 locked" | 문서 내 모순 | 사연 표의 `locked` 표기를 따름: 기본 6개(S01·S03·S04·S06·S07·S08), S02·S05는 선택으로 열림 |
| 3-3 날씨 "mood 합계" | 한 라운드에 반응이 여러 개(예: S07-r1 warm+cool) | 라운드별 반응 합의 **부호(−1/0/+1)** 를 라운드 점수로 쓰고 최근 3라운드 합산 |
| 9-1 "카메라가 도시 전체를 회전" | 2D 캔버스 | 줌 아웃 + 완만한 회전(±4°)·이동, 움직임 줄이기 시 정지 |
| 7-1 "4자리 닉네임 코드" vs "2~8자" | 모순 | 2~8자(글자·숫자·-·_) |
| QA 7 "heart 건물 유지 여부는 Phase 0 합의대로" | — | **도시를 분리**: 경제 도시(`seoulcity:v3:economy`)와 학생별 마음 도시(`heartcity:v1:{코드}:city`)는 따로 저장. 마음 건물은 경제 모드에 나타나지 않음 |
| 5-2 ⑤ 새로고침 시 재시작 | 배치 즉시 저장하면 반쯤 끝난 라운드가 남음 | 배치·에너지 차감은 메모리 초안으로만 두고 **성찰 제출 시 한 번에 저장** → 새로고침하면 그 사연 처음부터 |
| RoundLog 타입 | 일기장 보완·색 이유·S08 동적 반응 저장 필드 없음 | 선택 필드 추가: `supplement?`, `design.reason?`, `resolvedReactions?` (version 1 유지, 하위 호환) |
