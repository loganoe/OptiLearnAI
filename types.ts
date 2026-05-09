export enum Difficulty {
  Beginner = 'Beginner',
  Intermediate = 'Intermediate',
  Advanced = 'Advanced',
  Expert = 'Expert',
}

export interface Concept {
  id: string;
  title: string;
  instruction: string; // The "how-to" guide
  summary: string;
}

export type QuestionType = 'multiple_choice' | 'short_answer';

export interface Question {
  id: string;
  conceptId: string;
  type: QuestionType;
  text: string;
  options?: string[]; // Only for multiple_choice
  correctOptionIndex?: number; // Only for multiple_choice
  correctAnswerText?: string; // For short_answer (used for AI context, not direct matching)
  explanation: string;
}

export interface Curriculum {
  title: string;
  phase: 'learning' | 'study';
  concepts: Concept[];
  questions: Question[];
}

export interface AppConfig {
  apiKey: string;
  topicPrompt: string;
  file: File | null;
  fileData: string | null; // Base64
  fileMimeType: string | null;
  difficulty: Difficulty;
  isAutoMode: boolean;
  timeframeMinutes: number;
  conceptCount: number;
  questionsPerConcept: number;
  allowCalculator: boolean;
}

export type AppStatus = 
  | 'setup' 
  | 'generating_learning' 
  | 'learning_phase' 
  | 'generating_study' 
  | 'study_phase' 
  | 'summary' 
  | 'error';

export interface LearningState {
  currentQuestionIndex: number;
  answers: Record<string, string | number>; // Stores index (number) or text (string)
  results: Record<string, boolean>; // true if correct
  times: Record<string, number>; // Time taken in milliseconds
  score: number;
}
