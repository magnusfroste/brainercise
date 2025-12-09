import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { UserPlus } from 'lucide-react';

interface AddStudentDialogProps {
  onAdd: (name: string) => void;
  isLoading: boolean;
}

export function AddStudentDialog({ onAdd, isLoading }: AddStudentDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim());
    setName('');
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 font-mono border-2 shadow-sm">
          <UserPlus className="w-4 h-4" />
          Lägg till elev
        </Button>
      </DialogTrigger>
      <DialogContent className="border-2 border-foreground">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="font-mono">Lägg till ny elev</DialogTitle>
            <DialogDescription>Ange elevens förnamn för att börja spåra deras kognitiva träning.</DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-3">
            <div>
              <Label htmlFor="name" className="font-mono">Elevens förnamn</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="T.ex. Emma" className="mt-2 border-2" autoFocus />
            </div>
            <p className="text-xs text-muted-foreground bg-muted/50 p-2 rounded-md">
              💡 Av GDPR-skäl rekommenderar vi att endast använda förnamn för att minimera personuppgifter.
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="border-2">Avbryt</Button>
            <Button type="submit" disabled={!name.trim() || isLoading} className="border-2">{isLoading ? 'Lägger till...' : 'Lägg till'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
