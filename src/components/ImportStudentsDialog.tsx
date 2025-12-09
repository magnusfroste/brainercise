import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Upload, FileText, X, Check, AlertCircle, Download } from 'lucide-react';
import { toast } from 'sonner';

interface ImportStudentsDialogProps {
  onImport: (names: string[]) => Promise<unknown>;
  isLoading: boolean;
}

export function ImportStudentsDialog({ onImport, isLoading }: ImportStudentsDialogProps) {
  const [open, setOpen] = useState(false);
  const [parsedNames, setParsedNames] = useState<string[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseCSV = (content: string): string[] => {
    const names: string[] = [];
    
    // Split by newlines first
    const lines = content.split(/[\r\n]+/);
    
    for (const line of lines) {
      // Skip empty lines and header-like lines
      const trimmedLine = line.trim();
      if (!trimmedLine) continue;
      if (trimmedLine.toLowerCase().includes('namn') || trimmedLine.toLowerCase().includes('name')) continue;
      
      // If line contains comma or semicolon, split by those
      if (trimmedLine.includes(',') || trimmedLine.includes(';')) {
        const parts = trimmedLine.split(/[,;]/);
        for (const part of parts) {
          const name = part.trim().replace(/^["']|["']$/g, ''); // Remove quotes
          if (name && name.length > 0 && name.length <= 100) {
            names.push(name);
          }
        }
      } else {
        // Single name per line
        const name = trimmedLine.replace(/^["']|["']$/g, '');
        if (name && name.length > 0 && name.length <= 100) {
          names.push(name);
        }
      }
    }
    
    // Remove duplicates
    return [...new Set(names)];
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.csv') && !file.name.endsWith('.txt')) {
      toast.error('Endast CSV- eller TXT-filer stöds');
      return;
    }

    if (file.size > 1024 * 1024) { // 1MB limit
      toast.error('Filen är för stor (max 1MB)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const names = parseCSV(content);
      
      if (names.length === 0) {
        toast.error('Inga giltiga namn hittades i filen');
        return;
      }
      
      setParsedNames(names);
      setFileName(file.name);
    };
    reader.onerror = () => {
      toast.error('Kunde inte läsa filen');
    };
    reader.readAsText(file);
  };

  const removeName = (index: number) => {
    setParsedNames(prev => prev.filter((_, i) => i !== index));
  };

  const handleImport = async () => {
    if (parsedNames.length === 0) return;
    
    setImporting(true);
    try {
      await onImport(parsedNames);
      toast.success(`${parsedNames.length} elever importerade!`);
      setOpen(false);
      setParsedNames([]);
      setFileName(null);
    } catch (error) {
      toast.error('Något gick fel vid import');
    } finally {
      setImporting(false);
    }
  };

  const handleClose = () => {
    setOpen(false);
    setParsedNames([]);
    setFileName(null);
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) handleClose();
      else setOpen(true);
    }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 border-2 font-mono">
          <Upload className="w-4 h-4" />
          Importera CSV
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-mono">Importera elever</DialogTitle>
          <DialogDescription>
            Ladda upp en CSV- eller TXT-fil med elevernas förnamn. Ett namn per rad, eller kommaseparerade. 
            Av GDPR-skäl rekommenderar vi att endast använda förnamn.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!fileName ? (
            <div 
              className="border-2 border-dashed border-muted-foreground/50 rounded-lg p-8 text-center cursor-pointer hover:border-primary transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground mb-1">
                Klicka för att välja fil
              </p>
              <p className="text-xs text-muted-foreground">
                CSV eller TXT, max 1MB
              </p>
              <Input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                <FileText className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-mono flex-1">{fileName}</span>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-6 w-6"
                  onClick={() => {
                    setParsedNames([]);
                    setFileName(null);
                  }}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <div>
                <Label className="text-sm font-medium">
                  Förhandsvisning ({parsedNames.length} elever)
                </Label>
                {parsedNames.length > 0 ? (
                  <ScrollArea className="h-48 mt-2 border rounded-md p-2">
                    <div className="flex flex-wrap gap-2">
                      {parsedNames.map((name, index) => (
                        <Badge 
                          key={index} 
                          variant="secondary" 
                          className="gap-1 pr-1"
                        >
                          {name}
                          <button 
                            onClick={() => removeName(index)}
                            className="ml-1 hover:bg-destructive/20 rounded p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="h-48 mt-2 border rounded-md p-4 flex items-center justify-center">
                    <div className="text-center text-muted-foreground">
                      <AlertCircle className="w-8 h-8 mx-auto mb-2" />
                      <p className="text-sm">Inga namn att importera</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="bg-muted/50 rounded-md p-3 text-sm">
            <div className="flex items-center justify-between mb-2">
              <p className="font-medium">Filformat:</p>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 text-xs"
                onClick={() => {
                  const template = "Emma\nOscar\nMaja\nLiam\nElla";
                  const blob = new Blob([template], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = 'elever_mall.csv';
                  link.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="w-3 h-3" />
                Ladda ner mall
              </Button>
            </div>
            <code className="text-xs block bg-background p-2 rounded">
              Emma<br />
              Oscar<br />
              Maja
            </code>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Avbryt
          </Button>
          <Button 
            onClick={handleImport} 
            disabled={parsedNames.length === 0 || importing}
            className="gap-2"
          >
            {importing ? (
              <>Importerar...</>
            ) : (
              <>
                <Check className="w-4 h-4" />
                Importera {parsedNames.length} elever
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
