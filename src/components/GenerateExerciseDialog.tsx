import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Loader2, Lightbulb } from 'lucide-react';
import { CognitiveAbility, DifficultyLevel, ABILITY_LABELS, ABILITY_ICONS, DIFFICULTY_LABELS } from '@/types/database';
import { getRecommendedDifficulty } from '@/lib/difficulty';

interface StudentWithLevels {
  id: string;
  name: string;
  level_logical: number;
  level_memory: number;
  level_focus: number;
  level_spatial: number;
}

interface GenerateExerciseDialogProps {
  students: StudentWithLevels[];
  onGenerate: (params: { ability: CognitiveAbility; difficulty: DifficultyLevel; studentId?: string; studentName?: string }) => void;
  isGenerating: boolean;
}

const abilities: CognitiveAbility[] = ['logical', 'memory', 'focus', 'spatial'];
const difficulties: DifficultyLevel[] = ['beginner', 'easy', 'medium', 'hard', 'expert'];

export function GenerateExerciseDialog({ students, onGenerate, isGenerating }: GenerateExerciseDialogProps) {
  const [open, setOpen] = useState(false);
  const [ability, setAbility] = useState<CognitiveAbility>('logical');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('easy');
  const [studentId, setStudentId] = useState<string>('');

  const selectedStudent = students.find(s => s.id === studentId);
  const recommendedDifficulty = getRecommendedDifficulty(selectedStudent, ability);

  // Auto-update difficulty when student or ability changes
  useEffect(() => {
    if (selectedStudent) {
      setDifficulty(recommendedDifficulty);
    }
  }, [studentId, ability, recommendedDifficulty, selectedStudent]);

  const handleGenerate = () => {
    onGenerate({ ability, difficulty, studentId: studentId || undefined, studentName: selectedStudent?.name });
    setOpen(false);
  };

  const isRecommended = difficulty === recommendedDifficulty && selectedStudent;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 font-mono border-2 shadow-sm bg-primary">
          <Sparkles className="w-4 h-4" />
          Generera övning
        </Button>
      </DialogTrigger>
      <DialogContent className="border-2 border-foreground">
        <DialogHeader>
          <DialogTitle className="font-mono flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            AI-genererad övning
          </DialogTitle>
          <DialogDescription>
            Välj kognitiv förmåga och svårighetsgrad för att skapa en utskrivbar övning.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label className="font-mono">Tilldela elev (valfritt)</Label>
            <Select value={studentId || "none"} onValueChange={(v) => setStudentId(v === "none" ? "" : v)}>
              <SelectTrigger className="border-2">
                <SelectValue placeholder="Välj elev..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Ingen specifik elev</SelectItem>
                {students.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="font-mono">Kognitiv förmåga</Label>
            <Select value={ability} onValueChange={(v) => setAbility(v as CognitiveAbility)}>
              <SelectTrigger className="border-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {abilities.map((a) => (
                  <SelectItem key={a} value={a}>
                    {ABILITY_ICONS[a]} {ABILITY_LABELS[a]}
                    {selectedStudent && (
                      <span className="ml-2 text-muted-foreground text-xs">
                        (Lv.{a === 'logical' ? selectedStudent.level_logical 
                          : a === 'memory' ? selectedStudent.level_memory
                          : a === 'focus' ? selectedStudent.level_focus
                          : selectedStudent.level_spatial})
                      </span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="font-mono">Svårighetsgrad</Label>
              {selectedStudent && (
                <Badge variant="outline" className="gap-1 text-xs border-2">
                  <Lightbulb className="w-3 h-3" />
                  Rekommenderat: {DIFFICULTY_LABELS[recommendedDifficulty]}
                </Badge>
              )}
            </div>
            <Select value={difficulty} onValueChange={(v) => setDifficulty(v as DifficultyLevel)}>
              <SelectTrigger className="border-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {difficulties.map((d) => (
                  <SelectItem key={d} value={d}>
                    {DIFFICULTY_LABELS[d]}
                    {d === recommendedDifficulty && selectedStudent && (
                      <span className="ml-2 text-xs">✨</span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {isRecommended && (
              <p className="text-xs text-muted-foreground font-mono flex items-center gap-1">
                <Lightbulb className="w-3 h-3" />
                Anpassad efter {selectedStudent?.name}s nivå i {ABILITY_LABELS[ability].toLowerCase()}
              </p>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)} className="border-2">
            Avbryt
          </Button>
          <Button onClick={handleGenerate} disabled={isGenerating} className="border-2 gap-2">
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Genererar...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generera
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
