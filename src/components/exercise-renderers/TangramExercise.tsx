interface TangramPiece {
  shape: 'triangle' | 'square' | 'parallelogram';
  size: 'small' | 'medium' | 'large';
  color: string;
}

interface TangramData {
  targetShape: string;
  targetImage?: string[][];
  pieces: TangramPiece[];
  hint?: string;
}

interface TangramExerciseProps {
  data: TangramData | unknown;
}

const pieceShapes: Record<string, string> = {
  'triangle-small': '▲',
  'triangle-medium': '▲',
  'triangle-large': '▲',
  'square-small': '■',
  'square-medium': '■',
  'square-large': '■',
  'parallelogram-small': '▰',
  'parallelogram-medium': '▰',
  'parallelogram-large': '▰',
};

const sizeClasses: Record<string, string> = {
  small: 'text-xl',
  medium: 'text-3xl',
  large: 'text-5xl',
};

export function TangramExercise({ data }: TangramExerciseProps) {
  const exerciseData = data as TangramData;
  
  if (!exerciseData || !exerciseData.targetShape) {
    return (
      <div className="p-4 text-center text-muted-foreground">
        <p>Ingen tangram-data tillgänglig</p>
      </div>
    );
  }

  const { targetShape, targetImage, pieces, hint } = exerciseData;

  return (
    <div className="space-y-6">
      {/* Target shape to build */}
      <div className="text-center">
        <h3 className="text-lg font-bold mb-4">Bygg denna figur: {targetShape}</h3>
        
        {targetImage && targetImage.length > 0 ? (
          <div className="flex justify-center">
            <div 
              className="inline-grid gap-0 p-4 bg-card rounded-lg border-2 border-primary"
              style={{ 
                gridTemplateColumns: `repeat(${targetImage[0]?.length || 6}, minmax(0, 1fr))` 
              }}
            >
              {targetImage.map((row, rowIndex) =>
                row.map((cell, colIndex) => (
                  <div
                    key={`${rowIndex}-${colIndex}`}
                    className={`w-6 h-6 ${cell === '1' || cell === '#' ? 'bg-primary' : 'bg-transparent'}`}
                  />
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="p-8 bg-muted rounded-lg border-2 border-dashed border-primary">
            <span className="text-6xl">🏠</span>
            <p className="mt-2 text-muted-foreground">{targetShape}</p>
          </div>
        )}
      </div>

      {/* Available pieces */}
      <div className="space-y-2">
        <h4 className="text-center font-medium">Använd dessa bitar:</h4>
        <div className="flex flex-wrap justify-center gap-4 p-4 bg-accent/20 rounded-lg">
          {pieces && pieces.length > 0 ? (
            pieces.map((piece, index) => (
              <div
                key={index}
                className={`flex items-center justify-center w-16 h-16 bg-card rounded border-2 border-dashed ${sizeClasses[piece.size] || 'text-2xl'}`}
                style={{ color: piece.color || 'currentColor' }}
              >
                {pieceShapes[`${piece.shape}-${piece.size}`] || '◆'}
              </div>
            ))
          ) : (
            // Default tangram pieces
            <>
              <div className="flex items-center justify-center w-20 h-20 bg-card rounded border-2 border-dashed text-5xl text-red-500">▲</div>
              <div className="flex items-center justify-center w-20 h-20 bg-card rounded border-2 border-dashed text-5xl text-blue-500">▲</div>
              <div className="flex items-center justify-center w-14 h-14 bg-card rounded border-2 border-dashed text-3xl text-green-500">▲</div>
              <div className="flex items-center justify-center w-12 h-12 bg-card rounded border-2 border-dashed text-2xl text-yellow-500">▲</div>
              <div className="flex items-center justify-center w-12 h-12 bg-card rounded border-2 border-dashed text-2xl text-purple-500">▲</div>
              <div className="flex items-center justify-center w-14 h-14 bg-card rounded border-2 border-dashed text-3xl text-orange-500">■</div>
              <div className="flex items-center justify-center w-16 h-12 bg-card rounded border-2 border-dashed text-2xl text-pink-500">▰</div>
            </>
          )}
        </div>
      </div>

      {hint && (
        <div className="text-center p-3 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground">💡 Tips: {hint}</p>
        </div>
      )}

      <div className="text-center text-sm text-muted-foreground border-t pt-4">
        <p>Klipp ut bitarna och lägg dem så de bildar figuren ovan</p>
      </div>
    </div>
  );
}
