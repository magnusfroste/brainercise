interface SpatialData {
  figure?: string[][] | string;
  original?: string[][] | string;
  options?: (string[][] | string)[];
  rotation?: string;
  transform?: string;
  question?: string;
  answer?: string | number;
  shapes?: string[];
}

interface SpatialExerciseProps {
  data: SpatialData;
}

function renderFigure(figure: string[][] | string, label?: string, size: 'normal' | 'small' = 'normal') {
  const cellSize = size === 'small' ? 'w-6 h-6 text-sm' : 'w-10 h-10 text-lg';
  
  if (typeof figure === 'string') {
    return (
      <div className="border-2 border-foreground p-2 bg-background">
        {label && <p className="text-xs font-mono font-bold mb-1 text-center">{label}</p>}
        <pre className="font-mono text-sm leading-tight whitespace-pre text-center">
          {figure}
        </pre>
      </div>
    );
  }

  return (
    <div className="border-2 border-foreground p-2 bg-background inline-block">
      {label && <p className="text-xs font-mono font-bold mb-1 text-center">{label}</p>}
      {figure.map((row, rowIndex) => (
        <div key={rowIndex} className="flex justify-center">
          {row.map((cell, cellIndex) => (
            <div 
              key={cellIndex}
              className={`${cellSize} flex items-center justify-center ${
                cell === '█' || cell === '#' || cell === 'X' 
                  ? 'bg-foreground text-background' 
                  : 'bg-background'
              }`}
            >
              {cell !== ' ' && cell !== '.' ? cell : ''}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function SpatialExercise({ data }: SpatialExerciseProps) {
  const mainFigure = data.figure || data.original;

  // Handle rotation/transform exercise with options
  if (mainFigure && data.options && Array.isArray(data.options)) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <p className="font-mono text-sm mb-2">
            {data.question || `Vilken figur visar originalet ${data.rotation || data.transform || 'transformerat'}?`}
          </p>
          <div className="inline-block">
            {renderFigure(mainFigure, 'Original')}
          </div>
        </div>
        
        <div className="space-y-2">
          <p className="font-mono text-sm font-bold">Svarsalternativ:</p>
          <div className="flex flex-wrap justify-center gap-4">
            {data.options.map((option, index) => (
              <div key={index} className="text-center">
                {renderFigure(option, `${String.fromCharCode(65 + index)}`, 'small')}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Handle single figure with question
  if (mainFigure) {
    return (
      <div className="space-y-4 text-center">
        {data.question && (
          <p className="font-mono text-sm">{data.question}</p>
        )}
        <div className="inline-block">
          {renderFigure(mainFigure)}
        </div>
        {(data.rotation || data.transform) && (
          <p className="font-mono text-sm text-muted-foreground">
            Rita figuren {data.rotation || data.transform}
          </p>
        )}
      </div>
    );
  }

  // Handle shapes list
  if (data.shapes && Array.isArray(data.shapes)) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap justify-center gap-4">
          {data.shapes.map((shape, index) => (
            <div 
              key={index}
              className="w-20 h-20 flex items-center justify-center text-4xl border-2 border-foreground bg-background"
            >
              {shape}
            </div>
          ))}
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
