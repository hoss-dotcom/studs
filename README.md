# 🧱 Studs

![Studs sign-in](docs/login-preview.png)

A private chat app for our Roblox dev team. It has text channels, screenshots, GIFs,
stickers and loads of customization. It's built with React, Vite and Supabase.

## Setup (one time, about 10 minutes)

### 1. Create a Supabase project
Go to https://supabase.com, choose **New project**, and use any name and password.

### 2. Run the database setup
1. Open `supabase/schema.sql` and **change the invite code** `BRICK2026` near the top to your own secret code.
2. In Supabase, go to **SQL Editor**, then **New query**, paste the whole file and click **Run**.

### 3. Turn off email confirmation
Studs logs in with a **username and password**, like Waveform, so no emails are sent.
In Supabase, go to **Authentication**, then **Sign In / Providers**, then **Email**,
and turn **off "Confirm email"**.

### 4. Keys
The project URL and publishable key are already in `src/supabase.js`, so there's nothing to set up.
(To use a different Supabase project, copy `.env.example` to `.env` and fill it in.)

⚠️ Never put the `sb_secret_` / `service_role` key in this app.

### 5. Run it
```bash
npm install
npm run dev
```
Then open http://localhost:5173, click **Create account**, and enter a username, password and the invite code.

## Features
- 💬 Live text channels. Anyone can add channels with the ＋ button.
- 📸 Paste screenshots with Ctrl+V, drag and drop images, or use the 📎 button.
- 🧸 A shared sticker pack. Upload PNGs or GIFs that everyone can use.
- 📜 Luau code blocks: wrap code in ```` ``` ````. Shift+Enter adds a new line.
- 🎨 The customize menu (🎨) has:
  - theme presets
  - custom colours
  - fonts and roundness
  - animated GIF backgrounds
  - your avatar, name colour and status
- 🔒 Only people who entered the invite code can see anything, because Row Level Security enforces it.

## Adding a teammate later
Send them the invite code. To change the code, go to **Table Editor**, then `invite_codes`, and edit it.
Changing the code doesn't kick out people who already joined.

## Roadmap
- [ ] GIF search (GIPHY)
- [ ] Reactions and custom emoji
- [ ] Online and typing indicators (Supabase presence)
- [ ] Desktop app (Tauri)
- [ ] Voice channels (LiveKit)
