import { Student, ABILITY_LABELS, ABILITY_ICONS, CognitiveAbility } from '@/types/database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Trash2, User } from 'lucide-react';

interface StudentCardProps {
  student: Student;
  onSelect: (student: Student) => void;
  onDelete: (id: string) => void;
}

const abilities: CognitiveAbility[] = ['logical', 'memory', 'focus', 'spatial'];

export function StudentCard({ student, onSelect, onDelete }: StudentCardProps) {
  const getLevelForAbility = (ability: CognitiveAbility): number => {
    switch (ability) {
      case 'logical': return student.level_logical;
      case 'memory': return student.level_memory;
      case 'focus': return student.level_focus;
      case 'spatial': return student.level_spatial;
    }
  };

  const totalLevel = abilities.reduce((sum, ability) => sum + getLevelForAbility(ability), 0);
  const maxLevel = abilities.length * 10;

  return (
    <Card className="border-2 border-foreground shadow-md hover:shadow-lg transition-shadow cursor-pointer group">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3" onClick={() => onSelect(student)}>
            <div className="w-12 h-12 bg-secondary border-2 border-foreground flex items-center justify-center">
              <User className="w-6 h-6" />
            </div>
            <div>
              <CardTitle className="font-mono text-lg">{student.name}</CardTitle>
              <p className="text-sm text-muted-foreground font-mono">
                {student.total_points} poäng
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(student.id);
            }}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent onClick={() => onSelect(student)}>
        <div className="space-y-2">
          {abilities.map((ability) => (
            <div key={ability} className="flex items-center gap-2">
              <span className="w-6 text-center">{ABILITY_ICONS[ability]}</span>
              <span className="text-xs font-mono w-24 truncate">{ABILITY_LABELS[ability]}</span>
              <Progress 
                value={getLevelForAbility(ability) * 10} 
                className="flex-1 h-2 border border-foreground" 
              />
              <span className="text-xs font-mono w-8 text-right">Lv.{getLevelForAbility(ability)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-2 border-t-2 border-dashed border-muted-foreground">
          <div className="flex items-center justify-between text-sm font-mono">
            <span>Total progress</span>
            <span>{Math.round((totalLevel / maxLevel) * 100)}%</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
