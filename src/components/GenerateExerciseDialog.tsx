import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Loader2 } from 'lucide-react';
import { CognitiveAbility, DifficultyLevel, ABILITY_LABELS, ABILITY_ICONS, DIFFICULTY_LABELS } from '@/types/database';

interface GenerateExerciseDialogProps {
  students: Array<{ id: string; name: string }>;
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

  const handleGenerate = () => {
    const student = students.find(s => s.id === studentId);
    onGenerate({ ability, difficulty, studentId: studentId || undefined, studentName: student?.name });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 font-mono border-2 shadow-sm bg-primary"><Sparkles className="w-4 h-4" />Generera övning</Button>
      </DialogTrigger>
      <DialogContent className="border-2 border-foreground">
        <DialogHeader>
          <DialogTitle className="font-mono flex items-center gap-2"><Sparkles className="w-5 h-5" />AI-genererad övning</DialogTitle>
          <DialogDescription>Välj kognitiv förmåga och svårighetsgrad för att skapa en utskrivbar övning.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label className="font-mono">Kognitiv förmåga</Label>
            <Select value={ability} onValueChange={(v) => setAbility(v as CognitiveAbility)}>
              <SelectTrigger className="border-2"><SelectValue /></SelectTrigger>
              <SelectContent>{abilities.map((a) => (<SelectItem key={a} value={a}>{ABILITY_ICONS[a]} {ABILITY_LABELS[a]}</SelectItem>))}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="font-mono">Svårighetsgrad</Label>
            <Select value={difficulty} onValueChange={(v) => setDifficulty(v as DifficultyLevel)}>
              <SelectTrigger className="border-2"><SelectValue /></SelectTrigger>
              <SelectContent>{difficulties.map((d) => (<SelectItem key={d} value={d}>{DIFFICULTY_LABELS[d]}</SelectItem>))}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="font-mono">Tilldela elev (valfritt)</Label>
            <Select value={studentId} onValueChange={setStudentId}>
              <SelectTrigger className="border-2"><SelectValue placeholder="Välj elev..." /></SelectTrigger>
              <SelectContent><SelectItem value="">Ingen specifik elev</SelectItem>{students.map((s) => (<SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>))}</SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)} className="border-2">Avbryt</Button>
          <Button onClick={handleGenerate} disabled={isGenerating} className="border-2 gap-2">{isGenerating ? (<><Loader2 className="w-4 h-4 animate-spin" />Genererar...</>) : (<><Sparkles className="w-4 h-4" />Generera</>)}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
