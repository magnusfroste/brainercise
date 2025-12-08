import { CognitiveAbility, DifficultyLevel } from '@/types/database';

interface StudentLevels {
  level_logical: number;
  level_memory: number;
  level_focus: number;
  level_spatial: number;
}

export function getRecommendedDifficulty(
  student: StudentLevels | null | undefined,
  ability: CognitiveAbility
): DifficultyLevel {
  if (!student) return 'easy';

  const levelMap: Record<CognitiveAbility, number> = {
    logical: student.level_logical,
    memory: student.level_memory,
    focus: student.level_focus,
    spatial: student.level_spatial,
  };

  const level = levelMap[ability];

  // Map levels to difficulties:
  // Level 1-2: beginner
  // Level 3-4: easy
  // Level 5-6: medium
  // Level 7-8: hard
  // Level 9-10: expert
  if (level <= 2) return 'beginner';
  if (level <= 4) return 'easy';
  if (level <= 6) return 'medium';
  if (level <= 8) return 'hard';
  return 'expert';
}

export function getDifficultyColor(difficulty: DifficultyLevel): string {
  switch (difficulty) {
    case 'beginner': return 'text-green-600';
    case 'easy': return 'text-blue-600';
    case 'medium': return 'text-yellow-600';
    case 'hard': return 'text-orange-600';
    case 'expert': return 'text-red-600';
  }
}
