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
  transformation?: 'rotate90' | 'rotate180' | 'rotate270' | 'mirrorH' | 'mirrorV';
}

export const stations = [
  { ability: 'logical' as const, name: 'Mönsterverket', icon: '🧩', label: 'Logik' },
  { ability: 'memory' as const, name: 'Minnesvalvet', icon: '🧠', label: 'Minne' },
  { ability: 'focus' as const, name: 'Fokuspatrullen', icon: '🎯', label: 'Fokus' },
  { ability: 'spatial' as const, name: 'Formlabbet', icon: '📐', label: 'Spatial' },
];

export function rotateClockwise(grid: number[][]): number[][] {
  return (grid[0] ?? []).map((_, x) => grid.map(row => row[x]).reverse());
}

export const levelLabels = ['Alla nivåer', 'Nybörjare', 'Lätt', 'Medel', 'Svår', 'Expert'];

export function transformFigure(grid: number[][], transformation: Challenge['transformation']): number[][] {
  if (transformation === 'mirrorH') return grid.map(row => [...row].reverse());
  if (transformation === 'mirrorV') return [...grid].reverse().map(row => [...row]);
  let result = grid;
  const turns = transformation === 'rotate180' ? 2 : transformation === 'rotate270' ? 3 : 1;
  for (let i = 0; i < turns; i++) result = rotateClockwise(result);
  return result;
}

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}

function shuffle<T>(items: T[], seed: number): T[] {
  const random = seededRandom(seed);
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function moreLogic(): Challenge[] {
  const cycles = [
    ['🚀','🌙'], ['🐕','🐈','🐇'], ['🌻','🌻','🍀'], ['▲','●','■'], ['🍎','🍐','🍐'],
    ['☀️','☁️','🌧️','☁️'], ['🐟','🐟','🐚','🐚'], ['A','B','C'], ['1','1','2','2','3','3'],
  ];
  const symbolic = cycles.map((cycle,i): Challenge => {
    const length = 5 + i % 4;
    const answer = cycle[length % cycle.length];
    const options = shuffle([...new Set([...cycle,'★','◆','☂'])].slice(0,4),i+100);
    if (!options.includes(answer)) options[0] = answer;
    return { id: `logic-${i+4}`, ability: 'logical', level: 1 + Math.floor(i/3), title: ['Rymdväxlingen','Djurparaden','Blomstergruppen','Formtåget','Frukttrion','Vädervarvet','Havets par','Bokstavsloopen','Tal i par'][i], instruction: 'Vilken symbol fortsätter raden?', sequence: Array.from({length},(_,j) => cycle[j%cycle.length]), options, answer, hint: `Leta efter en grupp med ${cycle.length} symboler som upprepas.`, explanation: `Gruppen ${cycle.join(' → ')} upprepas. Nästa symbol är ${answer}.` };
  });
  const numeric = Array.from({length:18},(_,i): Challenge => {
    const family = Math.floor(i/3);
    const start = 2 + i % 3;
    const step = 2 + i % 3;
    let values: number[];
    let explanation: string;
    let hint: string;
    if (family === 0) { values = Array.from({length:6},(_,j) => start + j*step); explanation = `Lägg till ${step} varje gång.`; hint = 'Räkna hur mycket talet ökar varje gång.'; }
    else if (family === 1) { values = Array.from({length:6},(_,j) => 30 + start - j*step); explanation = `Dra bort ${step} varje gång.`; hint = 'Talen blir mindre med samma steg.'; }
    else if (family === 2) { values = Array.from({length:6},(_,j) => start*2**j); explanation = 'Dubbla talet varje gång.'; hint = 'Jämför talet med det föregående: hur många gånger större är det?'; }
    else if (family === 3) { values = [start]; for(let j=1;j<6;j++) values.push(values[j-1]+j+step); explanation = `Ökningarna är ${Array.from({length:5},(_,j)=> j+1+step).join(', ')}.`; hint = 'Räkna ut ökningarna mellan talen. Även ökningarna följer ett mönster.'; }
    else if (family === 4) { values = Array.from({length:6},(_,j)=>(j+start)**2); explanation = `Talen är kvadraterna av ${Array.from({length:6},(_,j)=>j+start).join(', ')}.`; hint = 'Prova att multiplicera ett heltal med sig självt.'; }
    else { values = [start,start+1]; for(let j=2;j<6;j++) values.push(values[j-2]+values[j-1]); explanation = 'Varje nytt tal är summan av de två föregående.'; hint = 'Prova att lägga ihop de två senaste talen.'; }
    const answer = values[5];
    return { id:`logic-${i+13}`, ability:'logical', level:Math.min(5,2+Math.floor(i/5)), title:`${['Stegräknaren','Nedräkningen','Dubbla spåret','Växande steg','Kvadratjakten','Summaspåret'][family]} ${i%3+1}`, instruction:'Vilket tal fortsätter serien?', sequence:values.slice(0,5).map(String), options:shuffle([answer,answer+step,answer-step,answer+step+1],i+300).map(String), answer:String(answer), hint, explanation:`${explanation} Nästa tal är ${answer}.` };
  });
  return [...symbolic,...numeric];
}

function moreMemory(): Challenge[] {
  const themes = [
    {name:'På utflykt',items:['🎒','🍎','🧃','🧢','🧭','🔦','🗺️','🥪','🚲','📷']},
    {name:'Djurens värld',items:['🐕','🐈','🐇','🦊','🐻','🐸','🐢','🦋','🐟','🦉']},
    {name:'Rymdresan',items:['🚀','🌙','⭐','🪐','☀️','🌍','🛰️','👽','☄️','🔭']},
    {name:'Musikstudion',items:['🎸','🥁','🎹','🎺','🎻','🎷','🎤','🪕','🎧','🪇']},
    {name:'Fruktmarknaden',items:['🍎','🍐','🍊','🍋','🍌','🍉','🍇','🍓','🍒','🥝']},
    {name:'Sportväskan',items:['⚽','🏀','🎾','🏈','🏓','🏸','🥊','⛸️','🎿','🏆']},
    {name:'Sifferkoden',items:['1','2','3','4','5','6','7','8','9','0']},
    {name:'Bokstavsvalvet',items:['A','B','C','D','E','F','G','H','J','K']},
    {name:'Verktygslådan',items:['🔑','🔨','🪛','🔧','✂️','🧲','🖌️','📏','💡','🔒']},
  ];
  return Array.from({length:27},(_,i): Challenge => {
    const level = Math.min(5,1+Math.floor(i/6));
    const theme = themes[i%themes.length];
    const items = shuffle(theme.items,2000+i).slice(0,level+3);
    return {id:`memory-${i+4}`,ability:'memory',level,title:`${theme.name} ${Math.floor(i/9)+1}`,instruction:'Memorera raden i ordning. Dölj den och lägg tillbaka symbolerna i samma ordning.',items,hint:'Dela upp raden i små grupper eller hitta på en berättelse.',explanation:`Rätt ordning är ${items.join(' → ')}.`};
  });
}

function moreFocus(): Challenge[] {
  const themes = [
    {name:'Bokstavsdetektiven',target:'b',symbols:['b','d','p','q']},
    {name:'Sifferpatrullen',target:'6',symbols:['6','9','8','0']},
    {name:'Formspanaren',target:'▲',symbols:['▲','△','▼','◆']},
    {name:'Nyckeljakten',target:'🔑',symbols:['🔑','🔒','🔨','🔧']},
    {name:'Fruktsökaren',target:'🍎',symbols:['🍎','🍐','🍒','🍅']},
    {name:'Månpatrullen',target:'🌙',symbols:['🌙','⭐','☀️','✨']},
    {name:'Bokstavsjakten',target:'M',symbols:['M','W','N','H']},
    {name:'Nollkollen',target:'0',symbols:['0','O','8','Q']},
    {name:'Pilkollen',target:'→',symbols:['→','←','↑','↓']},
  ];
  return Array.from({length:27},(_,i): Challenge => {
    const level = Math.min(5,1+Math.floor(i/6));
    const theme = themes[i%themes.length];
    const random = seededRandom(7000+i);
    const rows = 3+level;
    const cells = Array.from({length:rows*6},()=>theme.symbols[Math.floor(random()*theme.symbols.length)]);
    cells[0]=theme.target;
    const mixed = shuffle(cells,8000+i);
    return {id:`focus-${i+4}`,ability:'focus',level,title:`${theme.name} ${Math.floor(i/9)+1}`,instruction:`Markera alla ${theme.target}. Låt övriga symboler vara.`,target:theme.target,grid:Array.from({length:rows},(_,y)=>mixed.slice(y*6,y*6+6)),hint:'Följ en rad i taget. Jämför symbolens riktning och form noga.',explanation:`Endast ${theme.target} ska vara markerade. Kontrollera varje rad systematiskt.`};
  });
}

function moreSpatial(): Challenge[] {
  const transformations: NonNullable<Challenge['transformation']>[] = ['rotate90','rotate180','rotate270','mirrorH','mirrorV'];
  const instructions = {
    rotate90:'Vilken figur visar originalet vridet ett kvarts varv åt höger?',
    rotate180:'Vilken figur visar originalet vridet ett halvt varv?',
    rotate270:'Vilken figur visar originalet vridet ett kvarts varv åt vänster?',
    mirrorH:'Vilken figur visar originalet speglat från vänster till höger?',
    mirrorV:'Vilken figur visar originalet speglat uppifrån och ned?',
  };
  const names = {rotate90:'Högervarvet',rotate180:'Halvvarvet',rotate270:'Vänstervarvet',mirrorH:'Sidospegeln',mirrorV:'Vattenspegeln'};
  return Array.from({length:27},(_,i): Challenge => {
    const level = Math.min(5,1+Math.floor(i/6));
    const size = level > 3 ? 4 : 3;
    const random = seededRandom(10000+i);
    const transformation = transformations[i%5];
    let figure: number[][];
    let variants: number[][][];
    do {
      figure=Array.from({length:size},()=>Array.from({length:size},()=>random() > .55 ? 1 : 0));
      variants=[figure,...transformations.map(t=>transformFigure(figure,t))];
    } while(new Set(variants.map(v=>JSON.stringify(v))).size !== variants.length);
    const correct = transformFigure(figure,transformation);
    const distractors = shuffle(variants.filter(v=>JSON.stringify(v)!==JSON.stringify(correct)),11000+i).slice(0,3);
    const options = shuffle([correct,...distractors],12000+i);
    const correctIndex=options.findIndex(v=>JSON.stringify(v)===JSON.stringify(correct));
    return {id:`spatial-${i+4}`,ability:'spatial',level,title:`${names[transformation]} ${Math.floor(i/5)+1}`,instruction:instructions[transformation],figure,figures:options,correctIndex,transformation,hint:transformation.startsWith('mirror')?'Tänk på en spegel. Vid spegling byter kanterna plats utan att figuren vrids.':'Vrid hela figuren, inte enstaka rutor. Följ ett hörn när figuren roterar.',explanation:`Alternativ ${String.fromCharCode(65+correctIndex)} visar rätt ${transformation.startsWith('mirror')?'spegling':'vridning'}. Alla fyllda rutor följer med.`};
  });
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
  ...moreLogic(), ...moreMemory(), ...moreFocus(), ...moreSpatial(),
];

export function filterChallenges(ability: CognitiveAbility, level = 0, search = ''): Challenge[] {
  const query = search.trim().toLocaleLowerCase('sv');
  return challenges.filter(c => c.ability === ability && (!level || c.level === level) && (!query || `${c.title} ${c.instruction}`.toLocaleLowerCase('sv').includes(query)));
}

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