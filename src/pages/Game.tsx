import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Lightbulb, Printer, RotateCcw, Search, Trophy, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { challenges, filterChallenges, levelLabels, stations, isCorrect, type Challenge } from '@/lib/game-challenges';
import { GameWorksheetCollection, PixelFigure } from '@/components/GameWorksheet';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import robot from '@/assets/puzzle-robot.png';

const progressKey = 'hjarngym-practice-completed-v1';
function readProgress(): string[] {
  try { const saved: unknown = JSON.parse(localStorage.getItem(progressKey) ?? '[]'); return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string' && challenges.some(c => c.id === id)) : []; } catch { return []; }
}

function Mission({ challenge, onComplete, onNext, onPrint }: { challenge: Challenge; onComplete: (id: string) => void; onNext: () => void; onPrint: () => void }) {
  const [response, setResponse] = useState<string[]>([]);
  const [choice, setChoice] = useState('');
  const [hidden, setHidden] = useState(false);
  const [hint, setHint] = useState(false);
  const [result, setResult] = useState<'correct' | 'retry' | null>(null);
  const reset = () => { setResponse([]); setChoice(''); setHidden(false); setResult(null); setHint(false); };
  const toggle = (key: string) => { setResult(null); setResponse(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev,key]); };
  const check = () => { const correct = isCorrect(challenge, challenge.ability === 'memory' || challenge.ability === 'focus' ? response : choice); setResult(correct ? 'correct' : 'retry'); if (correct) onComplete(challenge.id); };
  const answered = challenge.ability === 'memory' ? hidden && response.length === challenge.items?.length : challenge.ability === 'focus' ? true : Boolean(choice);

  return <>
    <div className="mission-header flex flex-wrap items-start justify-between gap-4">
      <div><p className="text-sm font-mono text-muted-foreground mb-2">UPPDRAG {challenge.id.split('-')[1]?.padStart(2,'0')} · {levelLabels[challenge.level]}</p><h2 className="text-2xl font-bold">{challenge.title}</h2><p className="mt-3 text-muted-foreground max-w-xl">{challenge.instruction}</p></div>
      <Button variant="outline" onClick={onPrint}><Printer/> Skriv ut</Button>
    </div>
    <div className="mission-board">
      {challenge.sequence && <><div className="flex flex-wrap justify-center gap-3 mb-8">{challenge.sequence.map((item,i) => <div className="symbol-tile" key={i}>{item}</div>)}<div className="symbol-tile border-dashed">?</div></div><div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-lg mx-auto">{challenge.options?.map((option,i) => <Button key={option} variant="outline" aria-pressed={choice === option} disabled={result === 'correct'} className="answer-tile" onClick={() => { setChoice(option); setResult(null); }}><span className="text-xs font-mono text-muted-foreground">{String.fromCharCode(65+i)}</span><span className="text-2xl">{option}</span></Button>)}</div></>}
      {challenge.items && <div className="text-center">
        {!hidden ? <><div className="flex flex-wrap justify-center gap-3 mb-6">{challenge.items.map((item,i) => <div className="symbol-tile" key={i}>{item}</div>)}</div><Button onClick={() => setHidden(true)}>Jag är redo – dölj raden <ArrowRight/></Button></> : <>
          <div className="flex flex-wrap justify-center gap-2 mb-6" aria-label="Din minnesrad">{challenge.items.map((_,i) => <div className="symbol-tile" key={i}>{response[i] ?? <span className="text-base text-muted-foreground">{i+1}</span>}</div>)}</div>
          <div className="flex flex-wrap justify-center gap-2">{[...challenge.items].reverse().map((item) => <Button key={item} aria-label={`Lägg till ${item}`} variant="outline" className="symbol-tile" disabled={response.includes(item) || result === 'correct'} onClick={() => { setResponse(prev => [...prev,item]); setResult(null); }}>{item}</Button>)}</div>
          <Button aria-label="Ångra senaste symbolen" title="Ångra senaste symbolen" variant="ghost" className="mt-4" disabled={!response.length || result === 'correct'} onClick={() => { setResponse(prev => prev.slice(0,-1)); setResult(null); }}><RotateCcw/> Ångra</Button>
        </>}
      </div>}
      {challenge.grid && <><div className="focus-grid" aria-label="Sökfält med symboler">{challenge.grid.map((row,y) => <div className="grid grid-cols-6 gap-2" key={y}>{row.map((cell,x) => { const key = `${y}-${x}`; return <Button variant="outline" key={key} aria-label={`Rad ${y+1}, kolumn ${x+1}: ${cell}`} aria-pressed={response.includes(key)} disabled={result === 'correct'} className="focus-cell" onClick={() => toggle(key)}>{response.includes(key) ? <span className="relative">{cell}<X className="absolute inset-0 w-full h-full text-foreground"/></span> : cell}</Button>; })}</div>)}</div><p className="text-center text-sm text-muted-foreground mt-4">{response.length} markerade</p></>}
      {challenge.figure && <div className="text-center"><div className="flex items-center justify-center gap-5 mb-8"><PixelFigure grid={challenge.figure}/><span className="font-mono text-3xl" aria-hidden="true">{challenge.transformation?.startsWith('mirror') ? '↔' : challenge.transformation === 'rotate270' ? '↺' : '↻'}</span><span className="text-3xl">?</span></div><div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl mx-auto">{challenge.figures?.map((grid,i) => <Button key={i} aria-label={`Alternativ ${String.fromCharCode(65+i)}`} aria-pressed={choice === String(i)} variant="outline" className="spatial-answer" disabled={result === 'correct'} onClick={() => { setChoice(String(i)); setResult(null); }}><span className="text-sm font-mono">{String.fromCharCode(65+i)}</span><PixelFigure grid={grid}/></Button>)}</div></div>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-5">
      <div className="flex gap-1"><Button variant="ghost" onClick={() => setHint(prev => !prev)} aria-expanded={hint}><Lightbulb/> Ledtråd</Button><Button variant="ghost" size="icon" onClick={reset} aria-label="Börja om uppdraget" title="Börja om uppdraget"><RotateCcw/></Button></div>
      {result === 'correct' ? <Button onClick={onNext}>Nästa uppdrag <ArrowRight/></Button> : <Button disabled={!answered} onClick={check}><Check/> Kontrollera svar</Button>}
    </div>
    {hint && <div className="mission-hint mb-4"><Lightbulb className="shrink-0 h-5 w-5"/><p>{challenge.hint}</p></div>}
    {result && <div role="status" className={result === 'correct' ? 'mission-result mission-success' : 'mission-result'}>{result === 'correct' ? <><Trophy className="shrink-0 h-6 w-6"/><div><p className="font-bold">Bra tänkt! Uppdraget är klart.</p><p className="text-sm mt-1">{challenge.explanation}</p></div></> : <><Lightbulb className="shrink-0 h-6 w-6"/><div><p className="font-bold">Inte riktigt ännu – prova igen.</p><p className="text-sm mt-1">Du kan ändra ditt svar eller ta en ledtråd.</p></div></>}</div>}
  </>;
}

export default function Game() {
  const [ability, setAbility] = useState(stations[0].ability);
  const [index, setIndex] = useState(0);
  const [completed, setCompleted] = useState<string[]>(readProgress);
  const [storageWarning, setStorageWarning] = useState(false);
  const [level, setLevel] = useState(0);
  const [search, setSearch] = useState('');
  const [printSelection, setPrintSelection] = useState<Challenge[] | null>(null);
  const printBusy = useRef(false);
  const missions = filterChallenges(ability, level, search);
  const challenge = missions[index] ?? missions[0];
  const station = stations.find(s => s.ability === ability) ?? stations[0];
  const complete = (id: string) => { const next = [...new Set([...completed,id])]; setCompleted(next); try { localStorage.setItem(progressKey,JSON.stringify(next)); } catch { setStorageWarning(true); } };
  const next = () => { if (index < missions.length-1) setIndex(index+1); else setIndex(0); };
  const print = (selection: Challenge[]) => {
    if (printBusy.current || !selection.length) return;
    printBusy.current = true;
    setPrintSelection(selection);
    // Wait for the shared worksheet to commit before opening the browser print dialog.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const cleanup = () => { setPrintSelection(null); printBusy.current = false; };
      window.addEventListener('afterprint', cleanup, { once: true });
      window.print();
      cleanup();
    }));
  };

  return <div className="game-shell min-h-screen bg-background text-foreground">
    <header className="border-b-2 border-border"><div className="container py-4 flex flex-wrap justify-between items-center gap-3"><Link to="/" className="font-mono font-bold text-lg">🧠 HjärnGym</Link><Button variant="ghost" asChild><Link to="/dashboard"><ArrowLeft/> Lärarvyn</Link></Button></div></header>
    <main className="container py-8 sm:py-10">
      <div className="game-intro flex items-center justify-between gap-4 mb-8"><div><p className="text-sm font-mono text-muted-foreground mb-2">FRÅN SKÄRM TILL PÄRM</p><h1 className="text-3xl sm:text-4xl font-bold">HjärnGym: uppdragen</h1><p className="mt-3 text-muted-foreground">En klurig sak i taget. Ingen klocka att tävla mot.</p><p className="inline-flex items-center gap-2 mt-5 text-sm font-mono"><Trophy className="h-4 w-4"/> {completed.length} av {challenges.length} uppdrag klara</p></div><img src={robot} alt="En glad pusselrobot med penna och bok" className="w-24 sm:w-40 shrink-0" width={816} height={816}/></div>
      <nav aria-label="Välj förmåga" className="station-nav grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">{stations.map(s => <Button key={s.ability} variant="outline" aria-pressed={ability === s.ability} className="station-button" onClick={() => { setAbility(s.ability); setIndex(0); setSearch(''); }}><span className="text-2xl">{s.icon}</span><span className="text-left"><span className="block font-bold">{s.label}</span><span className="block text-xs text-muted-foreground">{completed.filter(id => challenges.find(c => c.id === id)?.ability === s.ability).length}/{challenges.filter(c => c.ability === s.ability).length} klara</span></span></Button>)}</nav>
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative flex-1 min-w-48"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground"/><Input aria-label="Sök uppdrag" placeholder="Sök uppdrag" className="pl-9" value={search} onChange={e => {setSearch(e.target.value);setIndex(0);}}/></div>
        <Select value={String(level)} onValueChange={value => {setLevel(Number(value));setIndex(0);}}><SelectTrigger className="w-44" aria-label="Svårighetsgrad"><SelectValue/></SelectTrigger><SelectContent>{levelLabels.map((label,i)=><SelectItem value={String(i)} key={i}>{label}</SelectItem>)}</SelectContent></Select>
        <Button variant="outline" disabled={!missions.length} onClick={() => print(missions)}><Printer/> Skriv ut samlingen ({missions.length})</Button>
      </div>
      <div className="grid lg:grid-cols-[220px_minmax(0,1fr)] gap-8">
        <aside><h2 className="font-mono font-bold mb-4">{station.name}</h2><div className="mission-list flex lg:flex-col gap-2">{missions.map((mission,i) => <Button variant="ghost" className="mission-link" key={mission.id} aria-label={mission.title} aria-current={index === i ? 'step' : undefined} onClick={() => setIndex(i)}><span className="font-mono">{mission.id.split('-')[1]?.padStart(2,'0')}</span><span className="hidden sm:inline flex-1 text-left whitespace-normal">{mission.title}</span>{completed.includes(mission.id) && <Check className="h-4 w-4"/>}</Button>)}</div><p className="text-xs text-muted-foreground mt-5">Övningspass · framsteg på den här enheten</p>{storageWarning && <p role="status" className="text-sm mt-3">Framstegen kan inte sparas på den här enheten just nu.</p>}{completed.length === challenges.length && <div className="mt-5 flex gap-2 items-center text-sm font-bold"><Trophy/> Alla uppdrag avklarade!</div>}</aside>
        <section className="min-w-0" aria-label="Aktuellt uppdrag">{challenge ? <Mission key={challenge.id} challenge={challenge} onComplete={complete} onNext={next} onPrint={() => print([challenge])}/> : <div className="py-12 text-center"><h2 className="text-xl font-bold">Inga uppdrag hittades</h2><Button variant="outline" className="mt-4" onClick={() => {setLevel(0);setSearch('');setIndex(0);}}>Visa alla uppdrag</Button></div>}</section>
      </div>
      <GameWorksheetCollection challenges={printSelection ?? (challenge ? [challenge] : [])}/>
    </main>
  </div>;
}