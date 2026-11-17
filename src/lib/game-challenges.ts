import type { CognitiveAbility } from '@/types/database';

export interface Challenge {
  id: string;
  ability: CognitiveAbility;
  level: number;
  title: string;
  instruction: string;
  hint: string;
  explanation: string;
  sequence?: string[];
  options?: string[];
  answer?: string;
  items?: string[];
  grid?: string[][];
  target?: string;
  figure?: number[][];
  figures?: number[][][];
  correctIndex?: number;
}

export const stations = [
  { ability: 'logical' as const, name: 'Mönsterverket', icon: '🧩', label: 'Logik' },
  { ability: 'memory' as const, name: 'Minnesvalvet', icon: '🧠', label: 'Minne' },
  { ability: 'focus' as const, name: 'Fokuspatrullen', icon: '🎯', label: 'Fokus' },
  { ability: 'spatial' as const, name: 'Formlabbet', icon: '📐', label: 'Spatial' },
];

export function rotateClockwise(grid: number[][]): number[][] {
  return grid[0].map((_, x) => grid.map(row => row[x]).reverse());
}

const figures = [
  [[1,0,0],[1,0,0],[1,1,0]],
  [[1,1,0],[0,1,0],[0,1,0]],
  [[1,0,1],[1,1,0],[0,1,0]],
];

export const challenges: Challenge[] = [
  { id: 'logic-1', ability: 'logical', level: 1, title: 'Stjärna eller måne?', instruction: 'Vilken symbol kommer härnäst?', sequence: ['⭐','🌙','⭐','🌙','⭐'], options: ['🌙','⭐','☀️','☁️'], answer: '🌙', hint: 'Två symboler turas om.', explanation: 'Stjärna, måne upprepas. Efter stjärnan kommer månen.' },
  { id: 'logic-2', ability: 'logical', level: 2, title: 'Den hemliga trion', instruction: 'Vilken symbol fortsätter mönstret?', sequence: ['🍎','🍎','🍐','🍎','🍎'], options: ['🍎','🍋','🍐','🍇'], answer: '🍐', hint: 'Dela upp serien i grupper om tre.', explanation: 'Två äpplen följs av ett päron i varje grupp.' },
  { id: 'logic-3', ability: 'logical', level: 3, title: 'Dubbelmaskinen', instruction: 'Vilket tal kommer härnäst?', sequence: ['3','6','12','24'], options: ['30','36','48','42'], answer: '48', hint: 'Jämför varje tal med talet före.', explanation: 'Varje tal är dubbelt så stort som det förra. 24 × 2 = 48.' },
  ...[4,6,8].map((count, i): Challenge => ({ id: `memory-${i+1}`, ability: 'memory', level: i+1, title: ['Packa ryggsäcken','Minnesresan','Valvets hemlighet'][i], instruction: 'Memorera symbolerna i ordning. Dölj dem när du är redo och bygg samma rad.', items: ['🍎','🚲','🌻','🐕','🎸','🚀','⚽','🔑'].slice(0,count), hint: 'Hitta på en liten berättelse där sakerna dyker upp i ordning.', explanation: 'Jämför din rad med originalet, en symbol i taget.' })),
  ...[4,5,6].map((size,i): Challenge => ({ id: `focus-${i+1}`, ability: 'focus', level: i+1, title: ['Stjärnspanaren','Bland planeter','Det stora sökandet'][i], instruction: 'Markera alla stjärnor. Låt de andra symbolerna vara.', target: '⭐', grid: Array.from({length:size},(_,y) => Array.from({length:6},(_,x) => ['⭐','🌙','☀️','✨','🌙'][(x*3+y*2+i)%5])), hint: 'Sök en rad i taget, från vänster till höger.', explanation: 'Alla ⭐ ska vara markerade, men ingen 🌙, ☀️ eller ✨.' })),
  ...figures.map((figure,i): Challenge => { const r90 = rotateClockwise(figure); const r180 = rotateClockwise(r90); const r270 = rotateClockwise(r180); return { id: `spatial-${i+1}`, ability: 'spatial', level: i+1, title: ['Ett kvarts varv','Vrid verkstaden','Rotationsmästaren'][i], instruction: 'Vilken figur visar originalet vridet ett kvarts varv åt höger?', figure, figures: [r180,figure,r90,r270], correctIndex: 2, hint: 'Tänk att du vrider hela pappret åt höger. Överkanten blir högerkanten.', explanation: 'Ett kvarts varv åt höger är 90°. Alternativ C visar samma figur efter vridningen.' }; }),
];

export function isCorrect(challenge: Challenge, response: string[] | string): boolean {
  if (challenge.ability === 'memory') return Array.isArray(response) && JSON.stringify(response) === JSON.stringify(challenge.items);
  if (challenge.ability === 'focus') {
    if (!Array.isArray(response)) return false;
    const targets = challenge.grid?.flatMap((row,y) => row.flatMap((cell,x) => cell === challenge.target ? [`${y}-${x}`] : [])) ?? [];
    const selected = new Set(response);
    return targets.length > 0 && selected.size === targets.length && targets.every(key => selected.has(key));
  }
  return response === (challenge.ability === 'spatial' ? String(challenge.correctIndex) : challenge.answer);
}