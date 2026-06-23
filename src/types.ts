export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
}

export interface UserProfile {
  uid: string;
  level: number;
  assessed: boolean;
}

export interface UserWord {
  id?: string;
  userId: string;
  word: string;
  meaning: string;
  sentences: string[];
  status: 'learning' | 'mastered';
  lastReviewed?: number; // timestamp ms
  addedAt: number;
}

export interface Question {
  id: string;
  text: string;
  options: string[];
  answer: string;
  difficulty: string;
}
