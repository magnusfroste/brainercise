import { Exercise, ABILITY_LABELS, ABILITY_ICONS, DIFFICULTY_LABELS, ExerciseContent } from '@/types/database';
import { ExerciseRenderer } from './exercise-renderers/ExerciseRenderer';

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
        <ExerciseRenderer 
          content={content?.content} 
          ability={exercise.ability}
        />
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

function renderContentToHtml(content: ExerciseContent['content'], ability: string): string {
  if (!content?.data) return '<p style="text-align: center; color: #666;">[Övningsinnehåll]</p>';
  
  const data = content.data as Record<string, unknown>;
  const type = content.type?.toLowerCase() || '';

  // Pattern/Sequence rendering
  if (type === 'pattern' || type === 'sequence' || ability === 'logical') {
    if (data.sequence && Array.isArray(data.sequence)) {
      const sequenceHtml = data.sequence.map((item: unknown) => 
        `<div style="width: 60px; height: 60px; display: flex; align-items: center; justify-content: center; font-size: 24px; border: 2px solid #000; background: #fff;">${item}</div>`
      ).join('');
      const questionBox = `<div style="width: 60px; height: 60px; display: flex; align-items: center; justify-content: center; font-size: 24px; border: 2px dashed #000; background: #f5f5f5;">?</div>`;
      
      let optionsHtml = '';
      if (data.options && Array.isArray(data.options)) {
        optionsHtml = `<div style="margin-top: 20px;"><strong>Svarsalternativ:</strong><div style="display: flex; gap: 12px; margin-top: 8px; flex-wrap: wrap;">` +
          data.options.map((opt: unknown, i: number) => 
            `<div style="width: 50px; height: 50px; display: flex; align-items: center; justify-content: center; font-size: 18px; border: 2px solid #000; background: #fff;">${String.fromCharCode(65 + i)}) ${opt}</div>`
          ).join('') + `</div></div>`;
      }
      
      return `<div style="display: flex; gap: 12px; flex-wrap: wrap; align-items: center; justify-content: center; padding: 20px; background: #f9f9f9; border-radius: 8px;">${sequenceHtml}${questionBox}</div>${optionsHtml}`;
    }
  }

  // Memory rendering
  if (type === 'memory' || type === 'memorize' || ability === 'memory') {
    const items = data.items || data.words || data.numbers || data.sequence;
    if (items && Array.isArray(items)) {
      const itemsHtml = (items as unknown[]).map((item: unknown) => 
        `<div style="padding: 12px 16px; font-size: 18px; border: 2px solid #000; background: #fff; min-width: 60px; text-align: center;">${item}</div>`
      ).join('');
      
      let questionsHtml = '';
      if (data.questions && Array.isArray(data.questions)) {
        questionsHtml = `<div style="margin-top: 24px; padding: 16px; border: 2px dashed #000;"><strong>Frågor (efter memorering):</strong><ol style="margin-top: 8px; padding-left: 20px;">` +
          data.questions.map((q: unknown) => `<li style="margin: 4px 0;">${q}</li>`).join('') + `</ol></div>`;
      }
      
      return `<div style="border: 4px solid #000; padding: 24px; background: #f9f9f9;"><div style="display: flex; flex-wrap: wrap; gap: 16px; justify-content: center;">${itemsHtml}</div></div>${data.hideAfter ? `<p style="margin-top: 12px; font-size: 14px; color: #666;">⏱️ Memorera i ${data.hideAfter}!</p>` : ''}${questionsHtml}`;
    }
  }

  // Maze rendering
  if (type === 'maze' || type === 'labyrinth' || type === 'labyrint') {
    if (data.ascii && typeof data.ascii === 'string') {
      return `<div style="border: 4px solid #000; padding: 16px; background: #fff; display: inline-block;"><pre style="font-size: 14px; line-height: 1.2;">${data.ascii}</pre></div><div style="margin-top: 12px; font-size: 12px;"><span style="display: inline-block; width: 20px; height: 20px; background: #22c55e; margin-right: 4px; vertical-align: middle;"></span>Start <span style="display: inline-block; width: 20px; height: 20px; background: #ef4444; margin: 0 4px 0 16px; vertical-align: middle;"></span>Mål</div>`;
    }
    const mazeGrid = data.grid || data.maze || data.rows;
    if (mazeGrid && Array.isArray(mazeGrid)) {
      const gridHtml = (mazeGrid as unknown[][]).map((row: unknown[]) => 
        `<div style="display: flex;">` + row.map((cell: unknown) => {
          const isWall = cell === '#' || cell === '█' || cell === '1' || cell === 'X';
          const isStart = cell === 'S' || cell === 'start';
          const isEnd = cell === 'E' || cell === 'end' || cell === 'M';
          const bg = isWall ? '#000' : isStart ? '#22c55e' : isEnd ? '#ef4444' : '#fff';
          const color = (isStart || isEnd) ? '#fff' : '#000';
          return `<div style="width: 24px; height: 24px; background: ${bg}; color: ${color}; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: bold;">${isStart ? 'S' : isEnd ? 'M' : ''}</div>`;
        }).join('') + `</div>`
      ).join('');
      return `<div style="border: 4px solid #000; display: inline-block;">${gridHtml}</div><div style="margin-top: 12px; font-size: 12px;"><span style="display: inline-block; width: 20px; height: 20px; background: #22c55e; margin-right: 4px; vertical-align: middle;"></span>Start <span style="display: inline-block; width: 20px; height: 20px; background: #ef4444; margin: 0 4px 0 16px; vertical-align: middle;"></span>Mål</div>`;
    }
  }

  // Difference/Strike-out rendering
  if (type === 'difference' || type === 'strikeout' || type === 'find' || type === 'count') {
    if (data.items && Array.isArray(data.items)) {
      const itemsHtml = data.items.map((item: unknown) => 
        `<span style="width: 40px; height: 40px; display: inline-flex; align-items: center; justify-content: center; font-size: 20px; border: 1px solid #ddd;">${item}</span>`
      ).join('');
      return `<div style="border: 2px solid #000; padding: 16px; background: #fff;"><div style="display: flex; flex-wrap: wrap; gap: 4px; justify-content: center;">${itemsHtml}</div></div>${data.target ? `<p style="margin-top: 16px; text-align: center;">✏️ Stryk alla: <span style="font-size: 24px; border: 2px solid #000; padding: 4px 8px;">${data.target}</span>${data.count !== undefined ? ` <span style="color: #666;">(det finns ${data.count} st)</span>` : ''}</p>` : ''}`;
    }
  }

  // Spatial rendering
  if (type === 'spatial' || type === 'rotation' || ability === 'spatial') {
    const figure = data.figure || data.original;
    if (figure && typeof figure === 'string') {
      return `<div style="text-align: center;"><div style="border: 2px solid #000; padding: 16px; background: #fff; display: inline-block;"><pre style="font-size: 16px; line-height: 1.2;">${figure}</pre></div>${data.question ? `<p style="margin-top: 12px;">${data.question}</p>` : ''}${data.rotation || data.transform ? `<p style="margin-top: 8px; color: #666;">Rita figuren ${data.rotation || data.transform}</p>` : ''}</div>`;
    }
  }

  // Fallback: render as formatted text/JSON
  if (typeof data === 'string') {
    return `<div style="white-space: pre-wrap;">${data}</div>`;
  }
  
  return `<pre style="white-space: pre-wrap; font-size: 12px; background: #f5f5f5; padding: 16px; border: 2px solid #000;">${JSON.stringify(data, null, 2)}</pre>`;
}

export function printExercise(exercise: Exercise) {
  const content = exercise.content as ExerciseContent;
  
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const contentHtml = renderContentToHtml(content?.content, exercise.ability);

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
          min-height: 200px; 
          margin-bottom: 24px;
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
        ${contentHtml}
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
