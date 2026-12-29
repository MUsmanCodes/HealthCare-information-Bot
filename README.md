# Healthcare Information Bot

Healthcare chatbot with doctor timings, hospital branches, medicines, appointment tokens and general health answers. Built with React, TypeScript, Vite and Google Gemini. Hospital, doctors and tokens are demo data.

## GitHub Pages version (`docs/`)

Runs without a server. Accounts and chats are saved only in the visitor's browser. It answers from built-in hospital data, and answers any health question after a Gemini key is added with **Connect AI**.

```bash
npm install
npm run build:pages
```

## Full version with server

Needs a host that runs Node.js. Put `GEMINI_API_KEY` in `.env`, never in the code, and secure `firestore.rules` first: the current rules let anyone read and change all data.

```bash
npm install
npm run dev
```
