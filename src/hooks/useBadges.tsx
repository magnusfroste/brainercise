import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

type Badge = Tables<'badges'>;

interface StudentLevels {
  level_logical: number;
  level_memory: number;
  level_focus: number;
  level_spatial: number;
  total_points: number;
}

export interface BadgeWithStatus extends Badge {
  earned: boolean;
}

export function useBadges(student?: StudentLevels | null) {
  const badgesQuery = useQuery({
    queryKey: ['badges'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('badges')
        .select('*')
        .order('required_level', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const getBadgesWithStatus = (): BadgeWithStatus[] => {
    if (!badgesQuery.data || !student) return [];

    return badgesQuery.data.map(badge => {
      let earned = false;

      if (badge.ability && badge.required_level) {
        // Ability-specific badge
        const levelMap: Record<string, number> = {
          logical: student.level_logical,
          memory: student.level_memory,
          focus: student.level_focus,
          spatial: student.level_spatial,
        };
        earned = levelMap[badge.ability] >= badge.required_level;
      } else if (badge.required_points) {
        // Points-based badge
        earned = student.total_points >= badge.required_points;
      }

      return { ...badge, earned };
    });
  };

  return {
    badges: getBadgesWithStatus(),
    allBadges: badgesQuery.data ?? [],
    isLoading: badgesQuery.isLoading,
  };
}
