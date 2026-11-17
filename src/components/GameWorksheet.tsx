import type { Challenge } from '@/lib/game-challenges';

export function PixelFigure({ grid }: { grid: number[][] }) {
  return <div className="pixel-figure" aria-label="Figur i rutnät">{grid.map((row,y) => <div className="flex" key={y}>{row.map((cell,x) => <span key={x} className={cell ? 'pixel-cell pixel-filled' : 'pixel-cell'} />)}</div>)}</div>;
}

export function GameWorksheet({ challenge }: { challenge: Challenge }) {
  return <div className="game-worksheet"><WorksheetPages challenge={challenge}/></div>;
}

export function GameWorksheetCollection({ challenges }: { challenges: Challenge[] }) {
  return <div className="game-worksheet">{challenges.map(challenge => <WorksheetPages key={challenge.id} challenge={challenge} answers={false}/>)}{challenges.map(challenge => <WorksheetPages key={challenge.id} challenge={challenge} questions={false}/>)}</div>;
}

function WorksheetPages({ challenge, questions = true, answers = true }: { challenge: Challenge; questions?: boolean; answers?: boolean }) {
  const targets = challenge.grid?.flatMap((row,y) => row.flatMap((cell,x) => cell === challenge.target ? [`rad ${y+1}, kolumn ${x+1}`] : []));
  return <>
    {questions && <section className="worksheet-page">
      <header><h1>HjärnGym</h1><p>Från skärm till pärm · {challenge.id} · Nivå {challenge.level}</p></header>
      <h2>{challenge.title}</h2><p>Förnamn: ____________________　 Datum: ______________</p>
      <p>{challenge.instruction}</p>
      {challenge.sequence && <><div className="worksheet-symbols">{challenge.sequence.join('　')}　?</div><p>{challenge.options?.map((option,i) => `${String.fromCharCode(65+i)}) ${option}`).join('　　 ')}</p></>}
      {challenge.items && <><div className="worksheet-symbols">{challenge.items.join('　')}</div><p>Täck raden när du har memorerat den.</p><p>Svar i ordning: __________________________________________________</p></>}
      {challenge.grid && <div className="worksheet-grid">{challenge.grid.map((row,i) => <div key={i}>{row.map((cell,x) => <span key={x}>{cell}</span>)}</div>)}</div>}
      {challenge.figure && <><PixelFigure grid={challenge.figure}/><div className="flex gap-8 mt-8">{challenge.figures?.map((grid,i) => <div key={i}><p>{String.fromCharCode(65+i)}</p><PixelFigure grid={grid}/></div>)}</div></>}
      <footer>Jag har tänkt klart: ☐　 Jag använde en ledtråd: ☐</footer>
    </section>}
    {answers && <section className="worksheet-page worksheet-answers">
      <h1>Facit · {challenge.title}</h1>
      <p>{challenge.explanation}</p>
      {challenge.items && <p>Rätt ordning: {challenge.items.join(' → ')}</p>}
      {targets && <><p>{targets.length} mål ({challenge.target}):</p><p>{targets.join(' · ')}</p></>}
      <h2>Ledtråd</h2><p>{challenge.hint}</p>
      <h2>Samtala efteråt</h2><p>Hur tänkte du? Vad hjälpte dig att hitta svaret? Vad vill du prova nästa gång?</p>
    </section>}
  </>;
}