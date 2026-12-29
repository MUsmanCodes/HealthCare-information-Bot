// Stands in for server.ts on GitHub Pages, which cannot run a server.
import { healthcareSystemInstruction } from '../lib/systemInstruction';
import { hospitalAnswer } from './answers';
import { demoUsers } from './seed';

export const isPages = import.meta.env.MODE === 'pages';
const AI_KEY = 'healthcare_gemini_key';
export const getAiKey = () => localStorage.getItem(AI_KEY) || '';
export const setAiKey = (k: string) => (k ? localStorage.setItem(AI_KEY, k) : localStorage.removeItem(AI_KEY));

const USERS = 'healthcare_users';
const users = (): any[] => JSON.parse(localStorage.getItem(USERS) || '[]');
const saveUsers = (u: any[]) => localStorage.setItem(USERS, JSON.stringify(u));
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function hash(password: string, salt: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 200000 }, key, 256));
}
const profile = ({ passwordHash, salt, token, ...p }: any) => p;

async function gemini(path: string, body: any) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': getAiKey() },
    body: JSON.stringify(body),
  });
  const out = await res.json();
  if (!res.ok) throw new Error(out.error?.message || 'Gemini request failed');
  return out;
}

async function chat({ messages, model, attachment, useWebSearch }: any) {
  if (!getAiKey()) {
    const me = users().find((u) => u.token === localStorage.getItem('healthcare_auth_token'));
    return { text: await hospitalAnswer(messages, attachment, me), sources: [] };
  }
  let system = healthcareSystemInstruction + `\n\nYour name is Aurora. Today is ${new Date().toDateString()}. Reply in the language of the user's last message. If it is Roman Urdu, reply in simple Roman Urdu. Keep answers short. You cannot create bookings: ask the user to use the Book a visit form. For possible emergencies, first tell the user to call the local emergency number (Pakistan: 1122 or 115).`;
  if (model === 'gpt-wrapper') system += '\n\nBe concise, highly structured, direct and slightly formal.';
  if (model === 'deepseek-wrapper') system += '\n\nExplain your reasoning step by step before the main answer.';
  const contents = messages.map((m: any, i: number) => {
    const parts: any[] = [{ text: m.text || 'Analyze this health-related file.' }];
    if (attachment && i === messages.length - 1) {
      if (attachment.type === 'image') parts.push({ inlineData: { data: attachment.data.split(',')[1], mimeType: attachment.mimeType || 'image/jpeg' } });
      else parts[0].text += `\n\n[ATTACHED FILE: ${attachment.name}]\n${attachment.data}\n[END OF ATTACHED FILE]`;
    }
    return { role: m.sender === 'user' ? 'user' : 'model', parts };
  });
  const body = { contents, systemInstruction: { parts: [{ text: system }] }, ...(useWebSearch ? { tools: [{ googleSearch: {} }] } : {}) };
  const wanted = model === 'gemini-2.5-pro' ? model : 'gemini-2.5-flash';
  let out;
  try {
    out = await gemini(`${wanted}:generateContent`, body);
  } catch (e: any) {
    if (/api key/i.test(e.message)) throw new Error('Your Gemini key is not valid. Press "AI connected" and add it again.');
    out = await gemini('gemini-flash-latest:generateContent', body);
  }
  const c = out.candidates?.[0];
  return {
    text: c?.content?.parts?.filter((p: any) => !p.thought).map((p: any) => p.text || '').join('') || 'No response generated.',
    sources: (c?.groundingMetadata?.groundingChunks || []).map((g: any) => g.web).filter((w: any) => w?.title && w?.uri),
  };
}

async function handle(path: string, b: any): Promise<any> {
  const all = users();
  if (path === '/api/chat') return chat(b);
  if (path === '/api/image-generate') throw new Error('Image generation needs the server version of this app.');
  if (path === '/api/auth/signup') {
    const email = b.email.toLowerCase();
    if (all.some((u) => u.email === email)) throw new Error('An account with this email address already exists.');
    const salt = crypto.randomUUID();
    const user = {
      uid: b.uid, email, salt, passwordHash: await hash(b.password, salt), token: crypto.randomUUID(),
      displayName: b.displayName, createdAt: new Date().toISOString(), isPremium: false, apiUsageCount: 0,
      role: 'user',
    };
    saveUsers([...all, user]);
    return { token: user.token, user: profile(user) };
  }
  if (path === '/api/auth/login') {
    // Demo accounts for visitors. They open sample data only.
    const demo = demoUsers.find((u) => u.email === b.email.toLowerCase());
    if (demo && b.password === 'demo1234' && !all.some((u) => u.email === demo.email)) all.push({ ...demo, salt: demo.uid, passwordHash: await hash('demo1234', demo.uid) });
    const user = all.find((u) => u.email === b.email.toLowerCase());
    if (!user || user.passwordHash !== (await hash(b.password, user.salt))) throw new Error('Invalid email or password. Accounts are saved only in the browser where they were created.');
    user.token = crypto.randomUUID();
    saveUsers(all);
    return { token: user.token, user: profile(user) };
  }
  if (path === '/api/auth/me') {
    const user = all.find((u) => u.token === b.token);
    if (!user) throw new Error('Invalid or expired session token.');
    return { user: profile(user) };
  }
  const user = all.find((u) => u.uid === b.uid);
  if (!user) throw new Error('User not found.');
  if (path === '/api/auth/update-premium') {
    user.isPremium = b.isPremium;
    saveUsers(all);
    return { user: profile(user) };
  }
  if (path === '/api/auth/delete') {
    saveUsers(all.filter((u) => u !== user));
    return { success: true };
  }
  throw new Error('Not found');
}

export async function apiFetch(path: string, init: RequestInit): Promise<Response> {
  if (!isPages) return fetch(path, init);
  try {
    return Response.json(await handle(path, JSON.parse(init.body as string)));
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 400 });
  }
}
