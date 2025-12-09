interface PatternData {
  sequence?: string[];
  options?: string[];
  answer?: string;
  rows?: string[][];
  missingIndex?: number;
}

interface PatternExerciseProps {
  data: PatternData;
}

export function PatternExercise({ data }: PatternExerciseProps) {
  // Handle sequence patterns (find next in sequence)
  if (data.sequence && Array.isArray(data.sequence)) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3 justify-center p-4 bg-secondary/30 rounded-lg border-2 border-dashed">
          {data.sequence.map((item, index) => (
            <div 
              key={index} 
              className="w-16 h-16 flex items-center justify-center text-2xl border-2 border-foreground bg-background font-mono"
            >
              {item}
            </div>
          ))}
          <div className="w-16 h-16 flex items-center justify-center text-2xl border-2 border-dashed border-foreground bg-muted font-mono">
            ?
          </div>
        </div>
        
        {data.options && Array.isArray(data.options) && (
          <div className="space-y-2">
            <p className="text-sm font-mono font-bold">Svarsalternativ:</p>
            <div className="flex flex-wrap gap-3 justify-center">
              {data.options.map((option, index) => (
                <div 
                  key={index}
                  className="w-14 h-14 flex items-center justify-center text-xl border-2 border-foreground bg-background font-mono"
                >
                  {String.fromCharCode(65 + index)}) {option}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Handle grid patterns (sudoku-like or matrix)
  if (data.rows && Array.isArray(data.rows)) {
    return (
      <div className="space-y-4">
        <div className="inline-block border-2 border-foreground">
          {data.rows.map((row, rowIndex) => (
            <div key={rowIndex} className="flex">
              {row.map((cell, cellIndex) => (
                <div 
                  key={cellIndex}
                  className={`w-12 h-12 flex items-center justify-center text-lg border border-foreground/30 font-mono ${
                    cell === '?' || cell === '' ? 'bg-muted border-2 border-dashed' : 'bg-background'
                  }`}
                >
                  {cell || '?'}
                </div>
              ))}
            </div>
          ))}
        </div>
        
        {data.options && (
          <div className="flex flex-wrap gap-2">
            <span className="text-sm font-mono font-bold">Alternativ:</span>
            {data.options.map((opt, i) => (
              <span key={i} className="px-2 py-1 border-2 border-foreground bg-secondary font-mono">
                {opt}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Fallback: render as text/JSON
  return (
    <div className="whitespace-pre-wrap font-mono text-sm bg-muted p-4 rounded border-2">
      {typeof data === 'string' ? data : JSON.stringify(data, null, 2)}
    </div>
  );
}
