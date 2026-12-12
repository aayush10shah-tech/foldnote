// Everything stays in this browser's localStorage. Nothing is sent anywhere.
export interface Saved { code: string; id: string; title: string; at: number }
export interface Progress { picks: (number | null)[]; seat: string; done: boolean }

const read = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
};
const write = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage full or blocked: the app still works for this visit */
  }
};

export const myLessons = (): Saved[] => read<Saved[]>('foldnote:lessons', []);
export function saveLesson(s: Saved) {
  write('foldnote:lessons', [s, ...myLessons().filter((x) => x.code !== s.code)].slice(0, 30));
}
export const loadProgress = (id: string): Progress | null => read<Progress | null>(`foldnote:p:${id}`, null);
export const saveProgress = (id: string, p: Progress) => write(`foldnote:p:${id}`, p);
