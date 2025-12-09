interface TextExerciseProps {
  data: unknown;
}

export function TextExercise({ data }: TextExerciseProps) {
  if (typeof data === 'string') {
    // Split by newlines and render with proper formatting
    const lines = data.split('\n');
    return (
      <div className="font-mono text-sm space-y-2 p-4 border-2 border-foreground bg-background">
        {lines.map((line, index) => (
          <p key={index} className={line.trim() === '' ? 'h-4' : ''}>
            {line}
          </p>
        ))}
      </div>
    );
  }

  // Handle object with text property
  if (data && typeof data === 'object' && 'text' in data) {
    return (
      <div className="font-mono text-sm p-4 border-2 border-foreground bg-background whitespace-pre-wrap">
        {String((data as { text: unknown }).text)}
      </div>
    );
  }

  // Handle arrays
  if (Array.isArray(data)) {
    return (
      <div className="font-mono text-sm p-4 border-2 border-foreground bg-background">
        <ol className="list-decimal list-inside space-y-2">
          {data.map((item, index) => (
            <li key={index}>{typeof item === 'string' ? item : JSON.stringify(item)}</li>
          ))}
        </ol>
      </div>
    );
  }

  // Fallback: pretty print JSON
  return (
    <div className="font-mono text-sm p-4 border-2 border-foreground bg-muted overflow-auto">
      <pre className="whitespace-pre-wrap">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}
