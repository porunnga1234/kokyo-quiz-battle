export interface QuestionMastery {
  correct: number;
  wrong: number;
  lastAnsweredAt: number;
}

export type ThemeMode = 'light' | 'dark';

export interface UserStorageState {
  playerId: string;
  nickname: string;
  soundEnabled: boolean;
  theme: ThemeMode;
  reviewList: string[]; // question IDs registered for solo review
  mastery: Record<string, QuestionMastery>;
}
