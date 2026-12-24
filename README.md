# Break This Website — Real-Time Interactive MVP

A minimalist, museum-grade website that begins in a pristine `#FAFAFA` state with one centered headline:

> **"This website is way too clean... Pay $1 to break it."**

Visitors can pay **$1 in crypto** (TON, Solana, or Polygon) to trigger stackable, real-time sabotages across **every** connected browser tab simultaneously — or pay **$5** to trigger **Nuke & Save**, which wipes all chaos with a dramatic 3-second animation and crowns them **"The Savior of the Website."**

---

## Folder Structure

```text
.
├── .gitignore
├── render.yaml                  # Free-tier Render Blueprint for backend
├── README.md
├── client/                      # React (Vite) + Tailwind CSS + Web Audio API
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vercel.json              # SPA rewrite config for Vercel
│   ├── vite.config.js           # Dev proxy for /api and /socket.io
│   └── src/
│       ├── App.jsx
│       ├── index.css            # Nested chaos transforms, filters, animations
│       ├── main.jsx
│       ├── constants/effects.js
│       ├── hooks/useChaosState.js
│       ├── utils/
│       │   ├── audioEngine.js   # Pure Web Audio API duck quack, sting, nuke SFX
│       │   └── socket.js
│       └── components/
│           ├── EmojiStormCanvas.jsx  # Capped 120-emoji 60fps physics layer
│           ├── HallOfFame.jsx        # Hall of Saviors, Hall of Shame, Activity Log
│           ├── HeroStage.jsx         # Museum headline, CTAs, Savior banner
│           ├── NukeOverlay.jsx       # 3-second nuclear flash & reset overlay
│           ├── PaymentModal.jsx      # Upright crypto checkout + Dev Test Mode
│           ├── QuackPopLayer.jsx     # Floating QUACK badges on clicks
│           ├── SafetyDock.jsx        # Mute, Reduce Motion, Dev Mode, Safe CTAs
│           └── TopHud.jsx            # Live stats bar & Live Chaos Feed ticker
└── server/                      # Node.js + Express + Socket.io
    ├── .env.example
    ├── package.json
    └── src/
        ├── config.js            # Prices, effects catalog, crypto networks
        ├── index.js             # Express, CORS, Helmet, Socket.io server
        ├── routes/api.js        # REST API, rate limiting, crypto webhooks
        ├── services/
        │   ├── cryptoPayments.js # OxaPay & Cryptomus invoice + HMAC verification
        │   └── sanitizer.js      # Nickname HTML/URL/profanity filtering
        └── state/
            ├── chaosStore.js     # In-memory global state & idempotent orders
            └── persistence.js    # Optional JSON snapshot persistence
```

---

## Architecture Highlights

- **Nested Chaos Layers**: `deep_fry` / `unreadable_font`, `upside_down` (`rotate(180deg)`), and `earthquake` (`@keyframes translate(...)`) live on separate nested containers so stacking them never cancels another effect.
- **Unbreakable Safe Layer**: `PaymentModal`, `SafetyDock`, `EmojiStormCanvas`, `QuackPopLayer`, and `NukeOverlay` are rendered **outside** all transformed/filtered containers. Even at 100% chaos, checkout modals and safety toggles stay upright, readable, and clickable.
- **Zero-Hosting Audio**: `audioEngine.js` synthesizes realistic nasal duck quacks, sabotage stings, and the 3-second nuke sequence purely with the Web Audio API.
- **Hard Emoji Cap**: `EmojiStormCanvas` strictly caps simultaneous bouncing emojis at **120** (`20` per purchase) so viral spikes never crash browsers.
- **Read-Only Sockets**: Clients cannot emit sabotage events over Socket.io; only verified backend webhooks (or Dev Test Mode when explicitly enabled) mutate global chaos state.

---

## Run Locally

> **Windows PowerShell note:** If PowerShell blocks `npm` scripts (`PSSecurityException`), use `npm.cmd` instead of `npm`.

### 1. Start the Backend (`/server`)

```bash
cd server
npm install
# (.env is already preconfigured for local dev with ALLOW_DEV_SIMULATION=true)
npm run dev
```

Backend runs on `http://localhost:4000`.

### 2. Start the Frontend (`/client`)

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in **two browser windows side by side** to watch real-time global chaos sync instantly!

### 3. Test Immediately with Dev Test Mode

- With `ALLOW_DEV_SIMULATION=true` in `server/.env`, a **Dev Mode: ON** toggle appears in the bottom-right Safe Dock.
- Click **Break It ($1)** or **Nuke & Save ($5)** and press the green **Dev Test: Simulate ... Instantly** button to trigger effects across all open tabs without spending crypto.
- To test the checkout QR UI and webhook confirmation flow, click **Pay $1 with TON Crypto**, then click **Dev Test: Simulate Webhook Paid**.

---

## Connecting Live Crypto Micro-Payments (OxaPay / Cryptomus)

The backend ships with `POST /api/webhooks/crypto` supporting HMAC/signature verification for both **OxaPay** and **Cryptomus**:

### Option A: OxaPay (Recommended for low fees & no KYC)
1. Create a merchant account at OxaPay and copy your **Merchant API Key**.
2. Set in `server/.env` (or Render Environment Variables):
   ```env
   PAYMENT_PROVIDER=oxapay
   OXAPAY_MERCHANT_API_KEY=your_oxapay_merchant_api_key
   PUBLIC_API_URL=https://your-backend.onrender.com
   PUBLIC_CLIENT_URL=https://your-frontend.vercel.app
   ALLOW_DEV_SIMULATION=false
   ```
3. Point OxaPay's callback/webhook URL to:
   `https://your-backend.onrender.com/api/webhooks/crypto`
   *(The server verifies the `hmac` header using HMAC-SHA512 over the raw request body.)*

### Option B: Cryptomus
1. Create a merchant project and copy your **Merchant ID** and **Payment API Key**.
2. Set:
   ```env
   PAYMENT_PROVIDER=cryptomus
   CRYPTOMUS_MERCHANT_ID=your_merchant_id
   CRYPTOMUS_API_KEY=your_api_key
   PUBLIC_API_URL=https://your-backend.onrender.com
   PUBLIC_CLIENT_URL=https://your-frontend.vercel.app
   ALLOW_DEV_SIMULATION=false
   ```
3. Point Cryptomus's webhook URL to:
   `https://your-backend.onrender.com/api/webhooks/crypto`

> **Persistence upgrade:** JSON persistence (`server/data/state.json`) works out of the box locally. Render's free tier uses an ephemeral disk, so if you want state to survive server restarts/redeploys in production, swap `loadState()` and `writeSnapshot()` in `server/src/state/persistence.js` for a free **MongoDB Atlas M0** cluster.

---

## Free-Tier Deployment Guide

### Step 1: Deploy Backend to Render (Free Web Service)
1. Push this repository to GitHub.
2. In **Render Dashboard**, click **New → Blueprint** (or **New → Web Service**).
3. If using Blueprint, Render automatically detects `render.yaml`. If creating manually:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free
4. Set environment variables on Render:
   - `NODE_ENV=production`
   - `CLIENT_ORIGIN=https://your-app.vercel.app` (your Vercel URL once deployed)
   - `PUBLIC_API_URL=https://your-server.onrender.com`
   - `PUBLIC_CLIENT_URL=https://your-app.vercel.app`
   - `ALLOW_DEV_SIMULATION=false` (set to `true` only if you want a public free-to-play demo)
   - `PAYMENT_PROVIDER=oxapay` (or `cryptomus`) + your API key
5. Verify deployment at `https://your-server.onrender.com/api/health`.

### Step 2: Deploy Frontend to Vercel (Free Hobby Plan)
1. In **Vercel Dashboard**, click **Add New → Project** and import the same GitHub repo.
2. Configure:
   - **Root Directory:** `client`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variables:
   - `VITE_API_URL=https://your-server.onrender.com`
   - `VITE_SOCKET_URL=https://your-server.onrender.com`
   - `VITE_DEV_MODE_ENABLED=false` (match `ALLOW_DEV_SIMULATION` on Render)
4. Deploy! Copy your live Vercel URL and paste it back into Render's `CLIENT_ORIGIN` and `PUBLIC_CLIENT_URL` variables, then redeploy the Render service.

> **Free-tier tip:** Render's free web services sleep after 15 minutes of inactivity. The first visitor wakes it up in ~20–30 seconds, and Socket.io automatically reconnects once awake.
