import { useState } from 'react';
import { ABILITY_LABELS, ABILITY_ICONS, DIFFICULTY_LABELS, ExerciseContent, CognitiveAbility, DifficultyLevel, Exercise } from '@/types/database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Printer, CheckCircle, Trash2, Clock, Eye } from 'lucide-react';
import { ExercisePreviewDialog } from './ExercisePreviewDialog';

interface ExerciseCardProps {
  exercise: {
    id: string;
    ability: CognitiveAbility;
    difficulty: DifficultyLevel;
    title: string;
    description: string | null;
    content: unknown;
    completed: boolean;
    score: number | null;
  };
  onPrint: (exercise: ExerciseCardProps['exercise']) => void;
  onComplete: (params: { exerciseId: string; score: number }) => void;
  onDelete: (id: string) => void;
}

export function ExerciseCard({ exercise, onPrint, onComplete, onDelete }: ExerciseCardProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const content = exercise.content as ExerciseContent;

  return (
    <>
      <Card className="border-2 border-foreground shadow-md group">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="outline" className="font-mono border-2">{ABILITY_ICONS[exercise.ability]} {ABILITY_LABELS[exercise.ability]}</Badge>
                <Badge variant="secondary" className="font-mono">{DIFFICULTY_LABELS[exercise.difficulty]}</Badge>
                {exercise.completed && <Badge className="bg-green-600 font-mono"><CheckCircle className="w-3 h-3 mr-1" />Klar</Badge>}
              </div>
              <CardTitle className="font-mono text-lg mt-2">{exercise.title}</CardTitle>
            </div>
            <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => onDelete(exercise.id)}><Trash2 className="w-4 h-4" /></Button>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-3">{exercise.description}</p>
          {content?.estimatedTime && <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3"><Clock className="w-3 h-3" /><span>{content.estimatedTime}</span></div>}
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" className="gap-1 font-mono border-2" onClick={() => setPreviewOpen(true)}><Eye className="w-4 h-4" />Visa</Button>
            <Button variant="outline" size="sm" className="gap-1 font-mono border-2" onClick={() => onPrint(exercise)}><Printer className="w-4 h-4" />Skriv ut</Button>
            {!exercise.completed && (
              <Button size="sm" className="gap-1 font-mono border-2" onClick={() => {
                const score = prompt('Ange poäng (0-10):');
                if (score !== null) onComplete({ exerciseId: exercise.id, score: Math.min(10, Math.max(0, parseInt(score) || 0)) });
              }}><CheckCircle className="w-4 h-4" />Markera klar</Button>
            )}
            {exercise.completed && exercise.score !== null && <span className="text-sm font-mono bg-secondary px-2 py-1 border-2">Poäng: {exercise.score}/{content?.maxScore || 10}</span>}
          </div>
        </CardContent>
      </Card>
      
      <ExercisePreviewDialog 
        exercise={exercise as unknown as Exercise} 
        open={previewOpen} 
        onOpenChange={setPreviewOpen} 
      />
    </>
  );
}
