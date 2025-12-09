interface DifferenceData {
  imageA?: string[][] | string;
  imageB?: string[][] | string;
  left?: string[][] | string;
  right?: string[][] | string;
  grid1?: string[][];
  grid2?: string[][];
  differences?: number;
  items?: string[];
  target?: string;
  count?: number;
}

interface DifferenceExerciseProps {
  data: DifferenceData;
}

function renderGrid(grid: string[][], label: string) {
  return (
    <div className="border-2 border-foreground p-2 bg-background">
      <p className="text-xs font-mono font-bold mb-2 text-center">{label}</p>
      {grid.map((row, rowIndex) => (
        <div key={rowIndex} className="flex justify-center">
          {row.map((cell, cellIndex) => (
            <div 
              key={cellIndex}
              className="w-8 h-8 flex items-center justify-center text-lg"
            >
              {cell}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function renderAscii(ascii: string, label: string) {
  return (
    <div className="border-2 border-foreground p-3 bg-background">
      <p className="text-xs font-mono font-bold mb-2 text-center">{label}</p>
      <pre className="font-mono text-sm leading-tight whitespace-pre">
        {ascii}
      </pre>
    </div>
  );
}

export function DifferenceExercise({ data }: DifferenceExerciseProps) {
  // Handle two grids to compare
  const gridA = data.imageA || data.left || data.grid1;
  const gridB = data.imageB || data.right || data.grid2;
  
  if (gridA && gridB) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap justify-center gap-6">
          {Array.isArray(gridA) 
            ? renderGrid(gridA as string[][], 'Bild A')
            : renderAscii(gridA as string, 'Bild A')
          }
          {Array.isArray(gridB)
            ? renderGrid(gridB as string[][], 'Bild B')
            : renderAscii(gridB as string, 'Bild B')
          }
        </div>
        {data.differences && (
          <p className="text-center font-mono text-sm">
            🔍 Hitta {data.differences} skillnader!
          </p>
        )}
      </div>
    );
  }

  // Handle "strike out" or counting exercises
  if (data.items && Array.isArray(data.items)) {
    return (
      <div className="space-y-4">
        <div className="border-2 border-foreground p-4 bg-background">
          <div className="flex flex-wrap gap-2 justify-center">
            {data.items.map((item, index) => (
              <span 
                key={index}
                className="w-10 h-10 flex items-center justify-center text-xl border border-foreground/20"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
        {data.target && (
          <p className="text-center font-mono">
            ✏️ Stryk alla: <span className="text-2xl border-2 border-foreground px-2 mx-1">{data.target}</span>
            {data.count !== undefined && <span className="text-muted-foreground ml-2">(det finns {data.count} st)</span>}
          </p>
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
