// 짧은글 진도 규칙. 순번이 아니라 편 id로 저장해서 편을 추가·재배열해도 기록이 어긋나지 않는다.
// done: 이번 회독에서 외운 편, pos: 이어서 할 편
export type PassageState = { round: number; pos: string; done: string[] };

export const initialPassage = (ids: string[]): PassageState => ({ round: 1, pos: ids[0], done: [] });

const firstUndone = (ids: string[], done: string[]) => ids.find((id) => !done.includes(id)) ?? ids[0];

// 저장된 값에서 쓸 수 있는 것만 남긴다
export const sanitizePassage = (raw: unknown, ids: string[]): PassageState => {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const round = typeof r.round === 'number' && Number.isInteger(r.round) && r.round >= 1 ? r.round : 1;
  const list: unknown[] = Array.isArray(r.done) ? r.done : [];
  const done = Array.from(new Set(list.filter((id): id is string => typeof id === 'string' && ids.includes(id))));
  if (done.length >= ids.length) return { round: round + 1, pos: ids[0], done: [] };
  const pos = typeof r.pos === 'string' && ids.includes(r.pos) && !done.includes(r.pos) ? r.pos : firstUndone(ids, done);
  return { round, pos, done };
};

// 한 편을 외웠다고 기록한다. first: 이번 회독에서 처음 외움, next: 이어서 할 편 (회독이 끝나면 null)
export const completePassageState = (s: PassageState, id: string, ids: string[]): { state: PassageState; first: boolean; next: string | null } => {
  const first = !s.done.includes(id);
  const done = first ? s.done.concat([id]) : s.done;
  if (ids.every((x) => done.includes(x))) return { state: { round: s.round + 1, pos: ids[0], done: [] }, first, next: null };
  const from = ids.indexOf(id);
  const next = [...ids.slice(from + 1), ...ids.slice(0, from + 1)].find((x) => !done.includes(x)) as string;
  return { state: { round: s.round, pos: next, done }, first, next };
};
