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

## Appointment emails from Gmail

No password is needed, and none may be put in this repository.

1. Open https://script.google.com with the hospital's Gmail account and create a project.
2. Paste `gmail-script/Code.gs` and save.
3. Deploy, New deployment, Web app. Execute as: Me. Who has access: Anyone. Allow the permission to send email.
4. Copy the web app address into `endpoint` in `public/email-config.json` and `docs/email-config.json`.

## Pictures and videos

The logo, medicine pictures and sign-in background are drawn by `tools/render3d.py` (`pip install bpy`, then `python tools/render3d.py public/media`). Videos: Pexels. Photos: Unsplash.

## Demo sign in

`admin@demo.pk` and `patient@demo.pk`, password `demo1234`. They open sample data in the visitor's own browser. Replace this sign in before using the project for real patients.
