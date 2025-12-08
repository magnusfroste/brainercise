import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { CognitiveAbility, DifficultyLevel, ExerciseContent } from '@/types/database';
import { toast } from 'sonner';
import type { Tables, TablesInsert } from '@/integrations/supabase/types';
import { triggerLevelUpCelebration } from '@/lib/confetti';

type Exercise = Tables<'exercises'>;
type ExerciseInsert = TablesInsert<'exercises'>;

export function useExercises(studentId?: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const exercisesQuery = useQuery({
    queryKey: ['exercises', user?.id, studentId],
    queryFn: async () => {
      if (!user) return [];
      let query = supabase
        .from('exercises')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (studentId) {
        query = query.eq('student_id', studentId);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const generateExerciseMutation = useMutation({
    mutationFn: async ({ 
      ability, 
      difficulty, 
      studentId,
      studentName 
    }: { 
      ability: CognitiveAbility; 
      difficulty: DifficultyLevel;
      studentId?: string;
      studentName?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');
      
      const { data: functionData, error: functionError } = await supabase.functions.invoke('generate-exercise', {
        body: { ability, difficulty, studentName }
      });

      if (functionError) throw new Error(functionError.message || 'Failed to generate exercise');
      if (functionData?.error) throw new Error(functionData.error);

      const exerciseContent = functionData.exercise as ExerciseContent;

      const insertData: ExerciseInsert = {
        user_id: user.id,
        student_id: studentId || null,
        ability,
        difficulty,
        title: exerciseContent.title,
        description: exerciseContent.description,
        content: JSON.parse(JSON.stringify(exerciseContent)),
      };

      const { data, error } = await supabase
        .from('exercises')
        .insert(insertData)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      toast.success('Övning genererad!');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Kunde inte generera övning');
    },
  });

  const completeExerciseMutation = useMutation({
    mutationFn: async ({ exerciseId, score }: { exerciseId: string; score: number }) => {
      // Get exercise to find student_id and ability
      const { data: exercise, error: fetchError } = await supabase
        .from('exercises')
        .select('student_id, ability')
        .eq('id', exerciseId)
        .single();
      
      if (fetchError) throw fetchError;

      // Mark exercise as completed
      const { data, error } = await supabase
        .from('exercises')
        .update({ completed: true, score, completed_at: new Date().toISOString() })
        .eq('id', exerciseId)
        .select()
        .single();
      if (error) throw error;

      // Update student progress if exercise is assigned to a student
      if (exercise.student_id) {
        const { error: progressError } = await supabase.rpc('update_student_progress', {
          p_student_id: exercise.student_id,
          p_ability: exercise.ability,
          p_score: score
        });
        if (progressError) console.error('Failed to update progress:', progressError);
      }

      return { ...data, leveledUp: score >= 7 && exercise.student_id };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      queryClient.invalidateQueries({ queryKey: ['students'] });
      if (data.leveledUp) {
        triggerLevelUpCelebration();
        toast.success(`🎉 Nivå upp! Övning klar med ${data.score} poäng!`);
      } else {
        toast.success(`Övning slutförd! Poäng: ${data.score}`);
      }
    },
  });

  const deleteExerciseMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('exercises').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['exercises'] }),
  });

  return {
    exercises: exercisesQuery.data ?? [],
    isLoading: exercisesQuery.isLoading,
    generateExercise: generateExerciseMutation.mutate,
    isGenerating: generateExerciseMutation.isPending,
    completeExercise: completeExerciseMutation.mutate,
    deleteExercise: deleteExerciseMutation.mutate,
  };
}
