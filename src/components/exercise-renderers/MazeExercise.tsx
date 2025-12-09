interface MazeData {
  grid?: string[][];
  maze?: string[][];
  rows?: string[][];
  start?: { x: number; y: number } | string;
  end?: { x: number; y: number } | string;
  ascii?: string;
}

interface MazeExerciseProps {
  data: MazeData;
}

export function MazeExercise({ data }: MazeExerciseProps) {
  // Handle ASCII maze (string format)
  if (data.ascii && typeof data.ascii === 'string') {
    return (
      <div className="space-y-4">
        <div className="border-4 border-foreground p-4 bg-background inline-block">
          <pre className="font-mono text-lg leading-tight whitespace-pre">
            {data.ascii}
          </pre>
        </div>
        <div className="flex gap-4 text-sm font-mono">
          <span className="flex items-center gap-2">
            <span className="w-6 h-6 bg-green-500 border-2 border-foreground flex items-center justify-center text-xs">S</span>
            Start
          </span>
          <span className="flex items-center gap-2">
            <span className="w-6 h-6 bg-red-500 border-2 border-foreground flex items-center justify-center text-xs">E</span>
            Mål
          </span>
        </div>
      </div>
    );
  }

  // Handle grid-based maze
  const mazeGrid = data.grid || data.maze || data.rows;
  if (mazeGrid && Array.isArray(mazeGrid)) {
    return (
      <div className="space-y-4">
        <div className="border-4 border-foreground inline-block bg-background">
          {mazeGrid.map((row, rowIndex) => (
            <div key={rowIndex} className="flex">
              {row.map((cell, cellIndex) => {
                const isWall = cell === '#' || cell === '█' || cell === '1' || cell === 'X';
                const isStart = cell === 'S' || cell === 'start';
                const isEnd = cell === 'E' || cell === 'end' || cell === 'M';
                
                return (
                  <div 
                    key={cellIndex}
                    className={`w-6 h-6 flex items-center justify-center text-xs font-bold ${
                      isWall 
                        ? 'bg-foreground text-background' 
                        : isStart 
                          ? 'bg-green-500 text-white'
                          : isEnd
                            ? 'bg-red-500 text-white'
                            : 'bg-background'
                    }`}
                  >
                    {isStart ? 'S' : isEnd ? 'M' : isWall ? '' : ''}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className="flex gap-4 text-sm font-mono">
          <span className="flex items-center gap-2">
            <span className="w-6 h-6 bg-green-500 border-2 border-foreground flex items-center justify-center text-xs font-bold text-white">S</span>
            Start
          </span>
          <span className="flex items-center gap-2">
            <span className="w-6 h-6 bg-red-500 border-2 border-foreground flex items-center justify-center text-xs font-bold text-white">M</span>
            Mål
          </span>
          <span className="flex items-center gap-2">
            <span className="w-6 h-6 bg-foreground border-2 border-foreground"></span>
            Vägg
          </span>
        </div>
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
