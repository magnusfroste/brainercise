export type CognitiveAbility = 'logical' | 'memory' | 'focus' | 'spatial';
export type DifficultyLevel = 'beginner' | 'easy' | 'medium' | 'hard' | 'expert';

export interface Student {
  id: string;
  user_id: string;
  name: string;
  avatar_url: string | null;
  level_logical: number;
  level_memory: number;
  level_focus: number;
  level_spatial: number;
  total_points: number;
  created_at: string;
  updated_at: string;
}

export interface Exercise {
  id: string;
  user_id: string;
  student_id: string | null;
  ability: CognitiveAbility;
  difficulty: DifficultyLevel;
  title: string;
  description: string | null;
  content: ExerciseContent;
  completed: boolean;
  score: number | null;
  completed_at: string | null;
  created_at: string;
}

export interface ExerciseContent {
  title: string;
  description: string;
  instructions: string;
  teacherNotes: string;
  content: {
    type: string;
    data: unknown;
  };
  estimatedTime: string;
  maxScore: number;
}

export interface Badge {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  ability: CognitiveAbility | null;
  required_level: number | null;
  required_points: number | null;
}

export interface StudentBadge {
  id: string;
  student_id: string;
  badge_id: string;
  earned_at: string;
}

export const ABILITY_LABELS: Record<CognitiveAbility, string> = {
  logical: 'Logiskt tänkande',
  memory: 'Arbetsminne',
  focus: 'Koncentration & fokus',
  spatial: 'Spatial förmåga'
};

export const ABILITY_ICONS: Record<CognitiveAbility, string> = {
  logical: '🧩',
  memory: '🧠',
  focus: '🎯',
  spatial: '📐'
};

export const DIFFICULTY_LABELS: Record<DifficultyLevel, string> = {
  beginner: 'Nybörjare',
  easy: 'Lätt',
  medium: 'Medel',
  hard: 'Svår',
  expert: 'Expert'
};
