interface StrikeoutData {
  grid: string[][];
  target: string;
  targetCount: number;
  instruction?: string;
}

interface StrikeoutExerciseProps {
  data: StrikeoutData | unknown;
}

export function StrikeoutExercise({ data }: StrikeoutExerciseProps) {
  const exerciseData = data as StrikeoutData;
  
  if (!exerciseData || !exerciseData.grid || !exerciseData.target) {
    return (
      <div className="p-4 text-center text-muted-foreground">
        <p>Ingen strikeout-data tillgänglig</p>
      </div>
    );
  }

  const { grid, target, targetCount, instruction } = exerciseData;

  return (
    <div className="space-y-4">
      <div className="text-center p-4 bg-primary/10 rounded-lg border-2 border-dashed border-primary/30">
        <p className="text-lg font-bold mb-2">
          {instruction || `Stryk alla ${target} du hittar!`}
        </p>
        <p className="text-sm text-muted-foreground">
          Det finns {targetCount} stycken att hitta
        </p>
      </div>
      
      <div className="flex justify-center">
        <div 
          className="inline-grid gap-2 p-4 bg-card rounded-lg border"
          style={{ 
            gridTemplateColumns: `repeat(${grid[0]?.length || 8}, minmax(0, 1fr))` 
          }}
        >
          {grid.map((row, rowIndex) =>
            row.map((cell, colIndex) => (
              <div
                key={`${rowIndex}-${colIndex}`}
                className="w-10 h-10 flex items-center justify-center text-2xl bg-background rounded border hover:bg-accent/20 transition-colors"
              >
                {cell}
              </div>
            ))
          )}
        </div>
      </div>

      <div className="text-center text-sm text-muted-foreground">
        <p>Rita ett streck över varje {target} du hittar</p>
      </div>
    </div>
  );
}
