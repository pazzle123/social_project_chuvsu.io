import {useEffect, useState} from 'react';
import {runProgram, tracks} from './car-program';
import './mini-games.css';

const starter = 'car()\n// Напиши следующую команду здесь';

export function MiniGames({role}: {role?: 'programmer' | 'lawyer'}) {
  return (
    <section className="wrap mini-games">
      {role && <a className="back" href="#/mini-games">← Все мини-игры</a>}
      {role === 'programmer' ? <ProgrammerGame/> : role === 'lawyer' ? <LawyerGame/> : (
        <>
          <h1>Мини-игры</h1>
          <p>Выбери профессию и попробуй выполнить одно из её заданий.</p>
          <div className="mini-games-selection">
            <a className="mini-game-card mini-game-card-code" href="#/mini-games/programmer">
              <span className="mini-game-icon" aria-hidden="true">&lt;/&gt;</span>
              <div><h2>Программист</h2><p>Напиши программу и проведи машину по трассе.</p></div>
              <span className="mini-game-start">Играть <span aria-hidden="true">→</span></span>
            </a>
            <a className="mini-game-card mini-game-card-law" href="#/mini-games/lawyer">
              <span className="mini-game-icon" aria-hidden="true">⚖</span>
              <div><h2>Юрист</h2><p>Изучи материалы дела и выбери, чем подкрепить свою позицию.</p></div>
              <span className="mini-game-start">Играть <span aria-hidden="true">→</span></span>
            </a>
          </div>
        </>
      )}
    </section>
  );
}

function ProgrammerGame() {
  const [level, setLevel] = useState(0);
  const [code, setCode] = useState(starter);
  const [result, setResult] = useState<ReturnType<typeof runProgram> | null>(null);
  const [cursor, setCursor] = useState(0);
  const track = tracks[level];
  const frame = result?.frames[cursor - 1];
  const playing = result !== null && cursor < result.frames.length;

  useEffect(() => {
    if (!playing) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setCursor(cursor + 1), reducedMotion ? 0 : 360);
    return () => window.clearTimeout(timer);
  }, [playing, cursor]);

  function reset(nextLevel: number) {
    setLevel(nextLevel);
    setCode(starter);
    setCursor(0);
    setResult(null);
  }

  function run() {
    setCursor(0);
    setResult(runProgram(code, track));
  }

  const status = playing
    ? `Выполняется строка ${frame?.line ?? result.frames[0].line}…`
    : result?.complete
      ? 'Финиш! Машина проехала маршрут и остановилась.' + (level + 1 === tracks.length ? ' Оба заезда пройдены.' : '')
      : result?.error
        ? `${result.error.line ? `Строка ${result.error.line}. ` : ''}${result.error.message}`
        : 'Нажми «Запустить», чтобы увидеть, что делает программа.';

  return (
    <>
      <div className="mini-game-heading"><h1>Программист</h1><span>Заезд {level + 1} из {tracks.length}</span></div>
      <h2>{track.title}</h2>
      <p>{track.goal}</p>
      <div className="mini-coding-layout">
        <div className="mini-workbench">
          <div className={`mini-programmer ${playing ? 'is-typing' : ''}`} aria-hidden="true">
            <span className="mini-programmer-hair"/><span className="mini-programmer-face"/>
            <span className="mini-programmer-shirt"/><span className="mini-programmer-hand"/>
            <span className="mini-programmer-chair"/>
          </div>
          <div className="mini-monitor">
            <div className="mini-monitor-bar"><span aria-hidden="true">● ● ●</span><label htmlFor="mini-code">Код машины</label></div>
            <textarea id="mini-code" value={code} spellCheck={false} autoCapitalize="off" autoComplete="off"
              maxLength={700} rows={6} readOnly={playing} onChange={event => {
                setCode(event.target.value);
                setResult(null);
              }}/>
          </div>
        </div>
        <div className="mini-game-controls mini-coding-controls">
          {result?.complete && !playing && level + 1 < tracks.length
            ? <button type="button" onClick={() => reset(level + 1)}>Следующий заезд</button>
            : <button type="button" onClick={run} disabled={playing}>Запустить</button>}
          <button type="button" className="secondary" onClick={() => reset(level)}>Сбросить</button>
        </div>
        <div className="mini-track-panel">
          <div className="mini-track-header"><h2>Трасса</h2><span>{frame?.position ?? 0} / {track.finish} клеток</span></div>
          <div className="mini-track" aria-hidden="true">
            <div className="mini-track-city"/>
            <div className="mini-road">
              <div className="mini-road-cells" style={{gridTemplateColumns: `repeat(${track.finish + 1}, 1fr)`}}>
                {Array.from({length: track.finish + 1}, (_, index) => (
                  <div className="mini-road-cell" key={index}>
                    <span>{index === 0 ? 'Старт' : index === track.finish ? 'Финиш' : index === track.charger ? '⚡' : index}</span>
                  </div>
                ))}
              </div>
              {frame && <div className={frame.stopped ? 'mini-car is-stopped' : 'mini-car'} style={{left: `${(frame.position + 0.5) * 100 / (track.finish + 1)}%`}}/>}
            </div>
          </div>
          <p role="status" className={`mini-game-status ${!playing && result?.complete ? 'mini-win' : ''}`}>{status}</p>
        </div>
      </div>
      <details className="mini-rules" open>
        <summary>Команды машины</summary>
        <ul>
          <li><code>car()</code> создаёт машину</li>
          <li><code>drive(2)</code> проезжает 2 клетки. Число можно менять</li>
          {track.charger !== null && <li><code>charge()</code> заряжает машину на станции ⚡</li>}
          <li><code>stop()</code> останавливает машину</li>
        </ul>
        <p>Пиши по одной команде на строку. Текст после <code>//</code> — комментарий.</p>
      </details>
    </>
  );
}

const evidence = [
  {title: 'Объявление', kind: 'На дверях мастерской', text: '«Мы возвращаем вещи вовремя». Конкретных дат в объявлении нет.'},
  {title: 'Квитанция', kind: 'Документ с подписью', text: 'Обе стороны подписали квитанцию: «Вернуть велосипед до 12 апреля». В журнале выдачи отмечено 15 апреля.'},
  {title: 'Сообщение друга', kind: 'Личная переписка', text: '«Мне кажется, они задержали ремонт». Друг не видел квитанцию и не присутствовал при выдаче.'},
];

function LawyerGame() {
  const [opened, setOpened] = useState<number[]>([]);
  const [active, setActive] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [won, setWon] = useState(false);

  function openDocument(index: number) {
    setActive(index);
    setOpened([...new Set([...opened, index])]);
  }

  return (
    <>
      <div className="mini-game-heading"><h1>Юрист</h1><span>Учебное дело</span></div>
      <h2>Велосипед из мастерской</h2>
      <p>Мастерская утверждает, что вернула велосипед вовремя. Изучи документы, выбери доказательство и представь его судье.</p>
      <div className="mini-coding-layout mini-law-layout">
        <div className="mini-case-files">
          <h2>Материалы дела</h2>
          <div className="mini-evidence-list">
            {evidence.map((item, index) => (
              <button type="button" className="mini-evidence" key={item.title} onClick={() => openDocument(index)}
                aria-pressed={opened.includes(index) && active === index}>
                <span aria-hidden="true">▤</span><span>{item.title}<small>{opened.includes(index) ? 'Изучено' : item.kind}</small></span>
              </button>
            ))}
          </div>
          {opened.length > 0 && <div className="mini-evidence-detail"><h3>{evidence[active].title}</h3><p>{evidence[active].text}</p></div>}
        </div>
        <div className="mini-court-panel">
          <div className="mini-court-scene" aria-hidden="true">
            <span className="mini-court-emblem">⚖</span>
            <div className="mini-player mini-judge"><i/><b/></div>
            <div className="mini-court-bench"/>
            <div className="mini-player mini-lawyer"><i/><b/></div>
            <div className="mini-court-podium"/>
          </div>
          <div className="mini-court-dialogue">
            <h2>Судья</h2>
            <p role="status">{won
              ? 'Дело завершено. Квитанция с подписью и запись о выдаче подтверждают просрочку на три дня.'
              : submitted
                ? 'Этот материал не подтверждает обе даты. Найди, где указаны обещанный срок и фактическая выдача.'
                : 'Какой материал подтверждает срок возврата и дату выдачи?'}</p>
          </div>
        </div>
      </div>
      {won ? <div className="mini-game-controls"><button type="button" onClick={() => {
        setOpened([]); setActive(0); setChosen(null); setSubmitted(false); setWon(false);
      }}>Сыграть заново</button><a className="button secondary" href="#/mini-games">Все мини-игры</a></div> : (
        <form className="mini-game-controls mini-law-form" onSubmit={event => {
          event.preventDefault();
          if (chosen === null) return;
          setSubmitted(true);
          setWon(chosen === 1);
        }}>
          <label>Доказательство<select value={chosen ?? ''} disabled={opened.length === 0} onChange={event => {
            setChosen(event.target.value === '' ? null : Number(event.target.value));
            setSubmitted(false);
          }}>
            <option value="">{opened.length ? 'Выбери изученный материал' : 'Сначала открой материал дела'}</option>
            {evidence.map((item, index) => opened.includes(index) && <option key={item.title} value={index}>{item.title}</option>)}
          </select></label>
          <button disabled={chosen === null || submitted}>Представить судье</button>
        </form>
      )}
    </>
  );
}
