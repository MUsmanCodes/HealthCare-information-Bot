import React, { useState } from 'react';
import { getAiKey, setAiKey } from './api';

export default function ConnectAI({ onChange }: { onChange: (on: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState('');
  const on = !!getAiKey();
  const save = (k: string) => { setAiKey(k.trim()); setKey(''); setOpen(false); onChange(!!k.trim()); };
  return (
    <>
      <button onClick={() => setOpen(true)} className="px-3 py-2 rounded-lg text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white whitespace-nowrap">
        {on ? 'AI connected' : 'Connect AI'}
      </button>
      {open && (
        <div className="fixed inset-0 bg-black/70 z-[100] flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); if (key.trim()) save(key); }}
            className="w-full max-w-md bg-white rounded-2xl p-6 space-y-4 text-left text-sm text-slate-600">
            <h3 className="text-lg font-bold text-slate-900">Connect Gemini AI</h3>
            <p>Get a key from <a className="text-teal-700 underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a> and paste it here. It is saved only in this browser. Your messages will then be sent to Google.</p>
            <input id="gemini-key" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Gemini API key" className="w-full px-3 py-3 border border-slate-300 rounded-lg text-slate-900" />
            <div className="flex justify-end gap-2">
              {on && <button type="button" onClick={() => save('')} className="px-3 py-2 text-red-700 font-bold">Remove key</button>}
              <button type="button" onClick={() => setOpen(false)} className="px-3 py-2 font-bold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-teal-600 text-white font-bold rounded-lg">Save</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
