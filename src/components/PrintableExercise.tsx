import { Exercise, ABILITY_LABELS, ABILITY_ICONS, DIFFICULTY_LABELS, ExerciseContent } from '@/types/database';

interface PrintableExerciseProps {
  exercise: Exercise;
}

export function PrintableExercise({ exercise }: PrintableExerciseProps) {
  const content = exercise.content as ExerciseContent;

  return (
    <div className="print-only p-8 max-w-2xl mx-auto font-mono">
      {/* Header */}
      <div className="flex items-center justify-between border-b-4 border-foreground pb-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">🧠 HjärnGym</h1>
          <p className="text-sm text-muted-foreground">Från skärm till pärm!</p>
        </div>
        <div className="text-right">
          <p className="text-lg">{ABILITY_ICONS[exercise.ability]} {ABILITY_LABELS[exercise.ability]}</p>
          <p className="text-sm">{DIFFICULTY_LABELS[exercise.difficulty]}</p>
        </div>
      </div>

      {/* Exercise Title */}
      <div className="mb-6">
        <h2 className="text-xl font-bold border-2 border-foreground p-3 bg-secondary inline-block">
          {content?.title || exercise.title}
        </h2>
      </div>

      {/* Student Info */}
      <div className="flex gap-8 mb-6 text-sm">
        <div className="flex items-center gap-2">
          <span className="font-bold">Namn:</span>
          <span className="border-b-2 border-dashed border-foreground w-40 inline-block">&nbsp;</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-bold">Datum:</span>
          <span className="border-b-2 border-dashed border-foreground w-24 inline-block">&nbsp;</span>
        </div>
      </div>

      {/* Instructions */}
      <div className="border-2 border-foreground p-4 mb-6 bg-muted">
        <h3 className="font-bold mb-2">📋 Instruktioner:</h3>
        <p>{content?.instructions || 'Följ övningen nedan'}</p>
      </div>

      {/* Main Content Area */}
      <div className="border-2 border-foreground p-6 min-h-[300px] mb-6">
        {content?.content?.data ? (
          <div className="whitespace-pre-wrap">
            {typeof content.content.data === 'string' 
              ? content.content.data 
              : JSON.stringify(content.content.data, null, 2)}
          </div>
        ) : (
          <p className="text-center text-muted-foreground">[Övningsinnehåll]</p>
        )}
      </div>

      {/* Score Section */}
      <div className="flex items-center justify-between border-t-2 border-foreground pt-4">
        <div className="flex items-center gap-2">
          <span className="font-bold">Poäng:</span>
          <span className="border-2 border-foreground w-12 h-8 inline-flex items-center justify-center">
            __
          </span>
          <span>/ {content?.maxScore || 10}</span>
        </div>
        <div className="flex items-center gap-4">
          <span>⭐</span>
          <span>⭐</span>
          <span>⭐</span>
        </div>
      </div>

      {/* Teacher Notes (only visible on printed page, separate section) */}
      {content?.teacherNotes && (
        <div className="mt-8 border-t-4 border-dashed border-foreground pt-4">
          <p className="text-xs text-muted-foreground mb-2">✂️ Klipp här - Anteckningar för pedagogen</p>
          <div className="border-2 border-foreground p-3 bg-secondary text-sm">
            <h4 className="font-bold mb-1">👩‍🏫 Pedagog-anteckningar:</h4>
            <p>{content.teacherNotes}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function printExercise(exercise: Exercise) {
  const content = exercise.content as ExerciseContent;
  
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${content?.title || exercise.title} - HjärnGym</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: 'Courier New', monospace; 
          padding: 40px; 
          max-width: 800px; 
          margin: 0 auto;
        }
        .header { 
          display: flex; 
          justify-content: space-between; 
          align-items: center;
          border-bottom: 4px solid #000; 
          padding-bottom: 16px; 
          margin-bottom: 24px; 
        }
        .title { font-size: 24px; font-weight: bold; }
        .subtitle { font-size: 12px; color: #666; }
        .ability { font-size: 18px; }
        .difficulty { font-size: 12px; }
        .exercise-title { 
          font-size: 20px; 
          font-weight: bold; 
          border: 2px solid #000; 
          padding: 12px; 
          background: #f5f5f5; 
          display: inline-block; 
          margin-bottom: 24px; 
        }
        .student-info { 
          display: flex; 
          gap: 32px; 
          margin-bottom: 24px; 
          font-size: 14px; 
        }
        .field { display: flex; align-items: center; gap: 8px; }
        .underline { 
          border-bottom: 2px dashed #000; 
          min-width: 160px; 
          height: 20px; 
        }
        .instructions { 
          border: 2px solid #000; 
          padding: 16px; 
          margin-bottom: 24px; 
          background: #f0f0f0; 
        }
        .instructions h3 { font-weight: bold; margin-bottom: 8px; }
        .content-area { 
          border: 2px solid #000; 
          padding: 24px; 
          min-height: 300px; 
          margin-bottom: 24px; 
          white-space: pre-wrap;
        }
        .score-section { 
          display: flex; 
          justify-content: space-between; 
          border-top: 2px solid #000; 
          padding-top: 16px; 
        }
        .score-box { 
          border: 2px solid #000; 
          width: 48px; 
          height: 32px; 
          display: inline-flex; 
          align-items: center; 
          justify-content: center; 
        }
        .stars { font-size: 24px; }
        .teacher-notes { 
          margin-top: 32px; 
          border-top: 4px dashed #000; 
          padding-top: 16px; 
        }
        .teacher-notes .cut-line { 
          font-size: 10px; 
          color: #666; 
          margin-bottom: 8px; 
        }
        .teacher-notes .content { 
          border: 2px solid #000; 
          padding: 12px; 
          background: #f5f5f5; 
          font-size: 14px; 
        }
        @media print {
          body { padding: 20px; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="title">🧠 HjärnGym</div>
          <div class="subtitle">Från skärm till pärm!</div>
        </div>
        <div style="text-align: right;">
          <div class="ability">${ABILITY_ICONS[exercise.ability]} ${ABILITY_LABELS[exercise.ability]}</div>
          <div class="difficulty">${DIFFICULTY_LABELS[exercise.difficulty]}</div>
        </div>
      </div>

      <div class="exercise-title">${content?.title || exercise.title}</div>

      <div class="student-info">
        <div class="field">
          <strong>Namn:</strong>
          <span class="underline"></span>
        </div>
        <div class="field">
          <strong>Datum:</strong>
          <span class="underline" style="min-width: 100px;"></span>
        </div>
      </div>

      <div class="instructions">
        <h3>📋 Instruktioner:</h3>
        <p>${content?.instructions || 'Följ övningen nedan'}</p>
      </div>

      <div class="content-area">
        ${typeof content?.content?.data === 'string' 
          ? content.content.data 
          : content?.content?.data 
            ? JSON.stringify(content.content.data, null, 2)
            : '[Övningsinnehåll]'}
      </div>

      <div class="score-section">
        <div class="field">
          <strong>Poäng:</strong>
          <span class="score-box">__</span>
          <span>/ ${content?.maxScore || 10}</span>
        </div>
        <div class="stars">⭐ ⭐ ⭐</div>
      </div>

      ${content?.teacherNotes ? `
        <div class="teacher-notes">
          <div class="cut-line">✂️ Klipp här - Anteckningar för pedagogen</div>
          <div class="content">
            <strong>👩‍🏫 Pedagog-anteckningar:</strong>
            <p>${content.teacherNotes}</p>
          </div>
        </div>
      ` : ''}

      <script>
        window.onload = function() { window.print(); }
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}
