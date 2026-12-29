// Stands in for Firebase on GitHub Pages: data stays in this browser (localStorage).
import { seed } from './seed';

type Row = Record<string, any>;
const KEY = 'healthcare_db';
const load = (): Record<string, Record<string, Row>> => {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
};
let data = load();
if (!localStorage.getItem(KEY + '_demo')) {
  seed(data);
  try { localStorage.setItem(KEY, JSON.stringify(data)); localStorage.setItem(KEY + '_demo', '1'); } catch { console.warn('Browser storage is full'); }
}
const listeners = new Set<() => void>();
window.addEventListener('storage', (e) => {
  if (e.key === KEY) { data = load(); listeners.forEach((f) => f()); }
});
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage is full: keep the text of the chats, drop attached files.
    try {
      localStorage.setItem(KEY, JSON.stringify(data, (k, v) => (k === 'attachmentData' ? null : v)));
    } catch { console.warn('Browser storage is full'); }
  }
  listeners.forEach((f) => f());
}

const snap = (id: string, row?: Row) => ({ id, exists: () => !!row, data: () => ({ ...row }) as any });
function run(q: any) {
  let rows = Object.entries(data[q.name] || {});
  for (const c of q.parts || []) {
    if (c.where) rows = rows.filter(([, r]) => r[c.where] === c.value);
    if (c.order) rows.sort(([, a], [, b]) => (a[c.order] < b[c.order] ? -1 : a[c.order] > b[c.order] ? 1 : 0) * c.dir);
  }
  const docs = rows.map(([id, r]) => snap(id, r));
  return { docs, size: docs.length, forEach: (f: (d: any) => void) => docs.forEach(f) };
}

export const initializeApp = (..._: any[]) => ({}) as any;
export const initializeFirestore = (..._: any[]) => ({ app: { options: { projectId: 'this browser' } } }) as any;
export const collection = (_: any, name: string) => ({ name }) as any;
export const doc = (_: any, name: string, id: string) => ({ name, id }) as any;
export const where = (field: string, _: string, value: any) => ({ where: field, value }) as any;
export const orderBy = (field: string, dir = 'asc') => ({ order: field, dir: dir === 'desc' ? -1 : 1 }) as any;
export const limit = (_: number) => ({}) as any;
export const query = (c: any, ...parts: any[]) => ({ name: c.name, parts }) as any;
export const getDocs = async (q: any) => run(q);
export const getDoc = async (d: any) => snap(d.id, data[d.name]?.[d.id]);
export async function setDoc(d: any, row: Row, opt?: { merge?: boolean }) {
  const t = (data[d.name] ??= {});
  t[d.id] = opt?.merge ? { ...t[d.id], ...row } : { ...row };
  save();
}
export async function addDoc(c: any, row: Row) {
  const id = crypto.randomUUID();
  await setDoc({ name: c.name, id }, row);
  return { id };
}
export const updateDoc = (d: any, row: Row) => setDoc(d, row, { merge: true });
export async function deleteDoc(d: any) {
  delete data[d.name]?.[d.id];
  save();
}
export function onSnapshot(q: any, next: (s: any) => void, _error?: (e: any) => void) {
  let on = true;
  const fire = () => queueMicrotask(() => { if (on) next(run(q)); });
  listeners.add(fire);
  fire();
  return () => { on = false; listeners.delete(fire); };
}

const unavailable = async (..._: any[]): Promise<any> => {
  throw new Error('This option is not available on the GitHub Pages version. Please use email and password.');
};
export const getAuth = (..._: any[]) => ({ currentUser: null }) as any;
export const onAuthStateChanged = (_: any, f: (u: any) => void) => { queueMicrotask(() => f(null)); return () => {}; };
export const signInAnonymously = async (..._: any[]) => ({ user: { uid: 'user_' + crypto.randomUUID() } }) as any;
export const signOut = async (..._: any[]) => {};
export const deleteUser = signOut;
export const updateProfile = signOut;
export const signInWithPopup = unavailable;
export const sendPasswordResetEmail = unavailable;
export const createUserWithEmailAndPassword = unavailable;
export const signInWithEmailAndPassword = unavailable;
export class GoogleAuthProvider {}
