import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Printer, X } from 'lucide-react';
import { Exercise, ABILITY_LABELS, ABILITY_ICONS, DIFFICULTY_LABELS, ExerciseContent } from '@/types/database';
import { ExerciseRenderer } from './exercise-renderers/ExerciseRenderer';
import { printExercise } from './PrintableExercise';

interface ExercisePreviewDialogProps {
  exercise: Exercise | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExercisePreviewDialog({ exercise, open, onOpenChange }: ExercisePreviewDialogProps) {
  if (!exercise) return null;

  const content = exercise.content as ExerciseContent;

  const handlePrint = () => {
    printExercise(exercise);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto border-4 border-foreground">
        <DialogHeader className="border-b-4 border-foreground pb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <Badge variant="outline" className="font-mono border-2">
                  {ABILITY_ICONS[exercise.ability]} {ABILITY_LABELS[exercise.ability]}
                </Badge>
                <Badge variant="secondary" className="font-mono">
                  {DIFFICULTY_LABELS[exercise.difficulty]}
                </Badge>
                {content?.estimatedTime && (
                  <Badge variant="outline" className="font-mono border-2">
                    ⏱️ {content.estimatedTime}
                  </Badge>
                )}
              </div>
              <DialogTitle className="font-mono text-xl">
                {content?.title || exercise.title}
              </DialogTitle>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Instructions */}
          {content?.instructions && (
            <div className="border-2 border-foreground p-4 bg-muted">
              <h3 className="font-mono font-bold mb-2">📋 Instruktioner:</h3>
              <p className="font-mono text-sm">{content.instructions}</p>
            </div>
          )}

          {/* Exercise Content */}
          <div className="border-2 border-foreground p-6 min-h-[200px]">
            <ExerciseRenderer 
              content={content?.content} 
              ability={exercise.ability}
            />
          </div>

          {/* Teacher Notes */}
          {content?.teacherNotes && (
            <div className="border-2 border-dashed border-foreground p-4 bg-secondary/30">
              <h3 className="font-mono font-bold mb-2">👩‍🏫 Pedagog-anteckningar:</h3>
              <p className="font-mono text-sm text-muted-foreground">{content.teacherNotes}</p>
            </div>
          )}

          {/* Score Info */}
          <div className="flex items-center gap-4 text-sm font-mono">
            <span>Max poäng: {content?.maxScore || 10}</span>
            <span className="text-muted-foreground">⭐ ⭐ ⭐</span>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t-2 border-foreground pt-4">
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)}
            className="font-mono border-2"
          >
            <X className="w-4 h-4 mr-2" />
            Stäng
          </Button>
          <Button 
            onClick={handlePrint}
            className="font-mono border-2"
          >
            <Printer className="w-4 h-4 mr-2" />
            Skriv ut
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
