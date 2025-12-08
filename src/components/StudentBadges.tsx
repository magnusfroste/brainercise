import { BadgeWithStatus } from '@/hooks/useBadges';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ABILITY_LABELS, CognitiveAbility } from '@/types/database';
import { Lock, Trophy } from 'lucide-react';

interface StudentBadgesProps {
  badges: BadgeWithStatus[];
  isLoading: boolean;
}

export function StudentBadges({ badges, isLoading }: StudentBadgesProps) {
  if (isLoading) {
    return (
      <Card className="border-2 border-foreground shadow-md">
        <CardContent className="py-8 text-center font-mono">
          Laddar märken...
        </CardContent>
      </Card>
    );
  }

  const earnedBadges = badges.filter(b => b.earned);
  const lockedBadges = badges.filter(b => !b.earned);

  return (
    <Card className="border-2 border-foreground shadow-md">
      <CardHeader>
        <CardTitle className="font-mono flex items-center gap-2">
          <Trophy className="w-5 h-5" />
          Märken ({earnedBadges.length}/{badges.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Earned badges */}
        {earnedBadges.length > 0 && (
          <div className="mb-6">
            <h4 className="font-mono text-sm text-muted-foreground mb-3">Intjänade</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {earnedBadges.map((badge) => (
                <div
                  key={badge.id}
                  className="flex flex-col items-center p-3 border-2 border-foreground bg-secondary shadow-sm text-center"
                >
                  <span className="text-3xl mb-2">{badge.icon}</span>
                  <span className="font-mono text-xs font-bold">{badge.name}</span>
                  {badge.ability && (
                    <span className="text-xs text-muted-foreground mt-1">
                      {ABILITY_LABELS[badge.ability as CognitiveAbility]}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Locked badges */}
        {lockedBadges.length > 0 && (
          <div>
            <h4 className="font-mono text-sm text-muted-foreground mb-3">Låsta</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {lockedBadges.map((badge) => (
                <div
                  key={badge.id}
                  className="flex flex-col items-center p-3 border-2 border-dashed border-muted-foreground bg-muted/50 text-center opacity-60"
                >
                  <div className="relative">
                    <span className="text-3xl mb-2 grayscale">{badge.icon}</span>
                    <Lock className="w-4 h-4 absolute -bottom-1 -right-1 text-muted-foreground" />
                  </div>
                  <span className="font-mono text-xs font-bold mt-2">{badge.name}</span>
                  <span className="text-xs text-muted-foreground mt-1">
                    {badge.required_level 
                      ? `Nivå ${badge.required_level}` 
                      : `${badge.required_points} poäng`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {badges.length === 0 && (
          <p className="text-center text-muted-foreground font-mono py-4">
            Inga märken tillgängliga
          </p>
        )}
      </CardContent>
    </Card>
  );
}
