export const tracks = [
  {
    title: 'Первый заезд',
    goal: 'Создай машину, проедь 4 клетки и остановись на финише.',
    finish: 4,
    charger: null,
  },
  {
    title: 'Подзарядка в пути',
    goal: 'Запаса хода хватит на 2 клетки. Заряди машину на станции и проедь ещё 3 клетки до финиша.',
    finish: 5,
    charger: 2,
  },
] as const;

type Track = (typeof tracks)[number];

export type DrivingFrame = {
  line: number;
  position: number;
  stopped: boolean;
};

export function runProgram(source: string, track: Track) {
  const frames: DrivingFrame[] = [];
  let position = 0;
  let stopped = false;
  let charged = track.charger === null;

  const fail = (line: number, message: string) => ({
    frames,
    complete: false,
    error: {line, message},
  });

  const lines = source.split(/\r?\n/);
  for (const [index, rawLine] of lines.entries()) {
    const line = index + 1;
    const command = rawLine.split('//', 1)[0].trim().replace(/;$/, '').trimEnd();
    if (!command) continue;

    const drive = /^drive\(\s*(\d+)\s*\)$/.exec(command);
    if (command === 'car()') {
      if (frames.length) return fail(line, 'Машина уже создана.');
    } else if (command === 'stop()' || command === 'charge()' || drive) {
      if (!frames.length) return fail(line, 'Сначала создай машину командой car().');
      if (stopped) return fail(line, 'Программа уже остановила машину. Поставь stop() в конец маршрута.');

      if (command === 'stop()') {
        stopped = true;
      } else if (command === 'charge()') {
        if (position !== track.charger) return fail(line, 'Заряжаться можно только на станции.');
        charged = true;
      } else if (drive) {
        const distance = Number(drive[1]);
        if (distance < 1) return fail(line, 'Укажи, сколько клеток проехать. Минимум — одна.');
        if (position + distance > track.finish) return fail(line, 'Команда выводит машину за финиш. Уменьши расстояние.');

        for (let step = 0; step < distance; step += 1) {
          if (!charged && position === track.charger) return fail(line, 'Заряд закончился. Добавь charge() на станции.');
          position += 1;
          frames.push({line, position, stopped});
        }
        continue;
      }
    } else {
      return fail(line, 'Неизвестная команда. Сверь её написание с подсказкой.');
    }

    frames.push({line, position, stopped});
  }

  if (!frames.length) return fail(0, 'Добавь car() в первую строку, чтобы создать машину.');
  if (position !== track.finish) return fail(0, 'Машина ещё не у финиша. Проверь расстояние.');
  if (!stopped) return fail(0, 'Машина у финиша. Добавь stop(), чтобы завершить заезд.');
  return {frames, complete: true, error: null};
}
