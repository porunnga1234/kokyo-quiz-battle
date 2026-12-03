export interface QuestionMastery {
  correct: number;
  wrong: number;
  lastAnsweredAt: number;
}

export interface UserStorageState {
  playerId: string;
  nickname: string;
  soundEnabled: boolean;
  reviewList: string[]; // question IDs registered for solo review
  mastery: Record<string, QuestionMastery>;
}
