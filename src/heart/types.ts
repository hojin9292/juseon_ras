export type { GameMode } from '../game/types';

export type Emotion = '서운함' | '짜증' | '불안' | '외로움' | '무력감' | '기대' | '고마움';

export type BuildType = 'mural' | 'green' | 'shelter' | 'light' | 'ramp' | 'play' | 'board';
export type Mood = 'warm' | 'mixed' | 'cool';
export type Casel =
  | 'self-awareness'
  | 'self-management'
  | 'social-awareness'
  | 'relationship'
  | 'decision-making';

export interface Resident {
  id: string;
  title: string; // '강변 할머니' 같은 역할명 (실명 금지)
  age: string; // '70대'
  avatar: string; // 주민 초상 및 3D 모델 키
}

export interface Reaction {
  /** '@warm' 이면 이전 라운드에서 warm 반응을 보인 주민 중 1명으로 치환 (S08) */
  residentId: string;
  text: string;
  mood: Mood;
}

export interface StoryResponse {
  id: string;
  label: string; // 버튼 문구
  desc: string; // 한 줄 설명
  buildType: BuildType;
  cost: number;
  designTarget: 'wall' | 'mural' | 'sign' | 'none'; // ④ 디자인 단계에서 칠할 대상
  reactions: Reaction[];
  unlocksStoryId?: string; // 트레이드오프: 이 응답이 여는 새 사연
  /** 렌더링 변형 (예: 조명 밝기) */
  variant?: string;
}

export interface Story {
  id: string;
  /** 챕터 id */
  chapter: string;
  /** 챕터 안에서의 순서 */
  order: number;
  casel: Casel[];
  resident: Resident;
  tileHint: { x: number; y: number } | 'auto'; // 사연 위치 (auto면 여는 라운드의 배치 위치 근처)
  text: string[]; // 문장 단위 → 근거 선택에 사용
  emotionHints: Emotion[]; // 반응 문구 분기용 (정답 아님)
  responses: StoryResponse[]; // 정확히 3개
  reflectionPrompt: string; // ⑤ 성찰 질문
  locked?: boolean; // true면 unlock 전까지 등장 안 함
  final?: boolean; // 챕터의 마지막 사연 (나를 위한 공간)
}

export interface RoundDesign {
  palette: string[];
  pattern: string;
  dataUrl: string;
  /** 작품 설명 (선택, 최대 100자) */
  reason?: string;
}

export interface RoundLog {
  storyId: string;
  play?: true;
  emotion?: Emotion;
  intensity?: 1 | 2 | 3 | 4 | 5;
  evidenceIdx?: number;
  /** 구버전 파일에는 두 항목이 없다. */
  hypothesisIdx?: number;
  decisionNote?: string;
  responseId: string;
  placedTile: { x: number; y: number };
  design: RoundDesign;
  reflection: string;
  createdAt: number;
  /** 마음 일기장에서 덧붙인 성찰 (라운드당 1회, +5) */
  supplement?: string;
  /** S08처럼 동적으로 정해진 반응 주민 */
  resolvedReactions?: Reaction[];
}

export interface HeartSave {
  version: 1;
  playerCode: string; // 학생이 정하는 닉네임 코드 (실명 금지 안내)
  energy: number;
  rounds: RoundLog[];
  unlocked: string[]; // 열린 사연 id
  completed: string[];
  stickers?: BuildType[];
  foundStars?: string[];
  trailRoutes?: Record<string, number[]>;
  cityStateRef: string; // 도시 세이브 키 참조
  tutorialSeen?: boolean;
  /** 엔딩을 본 적 있는지 */
  endingSeen?: boolean;
  /** 지금 진행 중인 챕터 (없으면 C1) */
  chapter?: string;
  /** 챕터별 마음 에너지 (현재 챕터 값은 energy에 있다) */
  energyByChapter?: Record<string, number>;
  /** 소개 카드를 본 챕터 */
  chapterIntroSeen?: string[];
}

export interface EngineOptions {
  /** 진행할 챕터 (없으면 save.chapter → C1) */
  chapter?: string;
  /** 교사 모드에서 켠 사연 id (없으면 전부) */
  enabled?: string[];
  /** 챕터 마지막 사연 전까지 진행할 최대 사연 수 (기본 7) */
  maxStories?: number;
}
