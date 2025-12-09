interface MemoryData {
  items?: string[];
  grid?: string[][];
  words?: string[];
  numbers?: (string | number)[];
  sequence?: string[];
  hideAfter?: string;
  questions?: string[];
}

interface MemoryExerciseProps {
  data: MemoryData;
}

export function MemoryExercise({ data }: MemoryExerciseProps) {
  // Handle grid of items to memorize
  if (data.grid && Array.isArray(data.grid)) {
    return (
      <div className="space-y-4">
        <div className="border-4 border-foreground p-4 bg-secondary/20 inline-block">
          {data.grid.map((row, rowIndex) => (
            <div key={rowIndex} className="flex justify-center">
              {row.map((item, itemIndex) => (
                <div 
                  key={itemIndex}
                  className="w-16 h-16 flex items-center justify-center text-2xl border-2 border-foreground bg-background m-1"
                >
                  {item}
                </div>
              ))}
            </div>
          ))}
        </div>
        {data.hideAfter && (
          <p className="text-sm font-mono text-muted-foreground">
            ⏱️ Studera i {data.hideAfter}, vänd sedan på pappret!
          </p>
        )}
      </div>
    );
  }

  // Handle list of items (words, numbers, sequence)
  const items = data.items || data.words || data.numbers || data.sequence;
  if (items && Array.isArray(items)) {
    return (
      <div className="space-y-4">
        <div className="border-4 border-foreground p-6 bg-secondary/20">
          <div className="flex flex-wrap justify-center gap-4">
            {items.map((item, index) => (
              <div 
                key={index}
                className="px-4 py-3 text-xl border-2 border-foreground bg-background font-mono min-w-[60px] text-center"
              >
                {item}
              </div>
            ))}
          </div>
        </div>
        {data.hideAfter && (
          <p className="text-sm font-mono text-muted-foreground">
            ⏱️ Memorera i {data.hideAfter}!
          </p>
        )}
        {data.questions && (
          <div className="border-2 border-dashed border-foreground p-4 mt-4">
            <p className="font-mono font-bold mb-2">Frågor (efter memorering):</p>
            <ol className="list-decimal list-inside space-y-2 font-mono">
              {data.questions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ol>
          </div>
        )}
      </div>
    );
  }

  // Fallback
  return (
    <div className="whitespace-pre-wrap font-mono text-sm bg-muted p-4 rounded border-2">
      {typeof data === 'string' ? data : JSON.stringify(data, null, 2)}
    </div>
  );
}
