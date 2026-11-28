# Mizan — ميزان · Good & Bad Deeds Tracker

> *Weigh your days. Grow your good.*

### 🔗 Live demo: **[mizan-ochre-nu.vercel.app](https://mizan-ochre-nu.vercel.app)**

[![Live on Vercel](https://img.shields.io/badge/Live_demo-mizan--ochre--nu.vercel.app-0F6B4F?style=for-the-badge&logo=vercel&logoColor=white)](https://mizan-ochre-nu.vercel.app)

![React](https://img.shields.io/badge/React_19-20232A?style=flat&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat&logo=threedotjs&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat&logo=firebase&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-0F172A?style=flat&logo=tailwindcss&logoColor=38BDF8)
![Tests](https://img.shields.io/badge/tests-59_passing-2bae85?style=flat)

Mizan (“the scale”) is a private web app for tracking your everyday **good and bad deeds**. Set daily, weekly, monthly or yearly goals, watch a **3D emoji face** brighten as your good grows (and sadden when bad deeds pile up), and reflect with **reports** you can export to PDF or CSV. The interface has a modern **Islamic theme**: geometric star patterns, mihrab-arch cards, lanterns, Bismillah and Hijri dates.

![Dashboard](docs/screenshots/dashboard.png)

| Landing (Three.js hero) | Reports | Mobile, light mode |
| --- | --- | --- |
| ![Landing](docs/screenshots/landing.png) | ![Reports](docs/screenshots/reports.png) | ![Mobile](docs/screenshots/mobile-light.png) |

---

## Features

- **Sign in** with Google or email/password (sign up, log in, password reset, log out). Sessions survive refreshes.
- **Two-tap logging**: choose *Good* / *Bad*, tap a preset — done. Or log a custom deed with a category, weight (1–5), date and private note. Edit, delete and **Undo**.
- **Goals** for every period — a target of good points and a limit for bad points. Progress rings, a **streak** counter and a small celebration when a goal is reached.
- **3D mood face** (Three.js, built procedurally — no model files). Seven states from *Very sad* to *Radiant*, morphing smoothly. Eyes follow your cursor; it blinks, floats, cries a tear when very sad and glows gold when radiant.
- **Reports**: day / week / month / year / custom ranges, summary cards, good-vs-bad chart, category donut, GitHub-style calendar heatmap, top deeds, a full entries table. **Export PDF / CSV**, print-friendly view.
- **Islamic UI**: animated 8-point-star background, arch cards, Amiri & Reem Kufi fonts, Bismillah, Hijri (Umm al-Qura) + Gregorian dates, dark mode by default with a light mode saved per user.
- **Private by design**: Firestore rules let each user read/write only their own data; no public profiles; export all data as JSON; delete account + all data.
- **Works offline**: Firestore offline persistence — deeds logged without internet sync later.
- Responsive (mobile bottom nav), keyboard accessible, respects *prefers-reduced-motion*.

## Tech stack

| Area | Choice |
| --- | --- |
| Frontend | Vite + React 19 (JavaScript) + React Router |
| Styling | Tailwind CSS v4 + Framer Motion |
| 3D | Three.js via @react-three/fiber + @react-three/drei |
| Auth / DB | Firebase Authentication + Cloud Firestore (modular SDK, offline cache) |
| Charts | Recharts |
| Export | jsPDF + jspdf-autotable, CSV |
| Dates | Date keys (`YYYY-MM-DD`) + `Intl` (Hijri via `islamic-umalqura`) |
| Tests | Vitest (pure logic) |
| Hosting | Vercel · Version control: Git + GitHub |

## Project structure

```
src/
  firebase/     config.js · auth.js · db.js        ← every Firebase call lives here
  context/      AuthContext.jsx · ThemeContext.jsx
  hooks/        useDeeds · useGoals · useMood · useReport · useEnvironment
  lib/          mood.js · dates.js · reports.js · exportPdf.js · exportCsv.js · deedMeta.js   ← pure, tested
  components/
    layout/     AppLayout, Logo, ThemeToggle, ProtectedRoute, LoadingScreen, SetupNotice, DeleteAccountDialog
    ui/         Modal, Toast, SegmentedControl, ProgressRing, Icons, StarIcon, QuoteCard, ErrorBoundary
    deeds/      QuickAdd, DeedForm, DeedList, PresetManager, CategoryManager
    goals/      GoalProgressCard, GoalEditor, StreakBadge, Celebration
    face/       MoodPanel, MoodFace (canvas), FaceModel (procedural face)
    reports/    RangePicker, SummaryCards, TrendChart, CategoryDonut, CalendarHeatmap, TopDeeds, DeedsTable
    background/ StarPattern (SVG), HeroScene (Three.js landing hero)
  pages/        Landing, Login, Dashboard, Goals, Reports, Settings, NotFound
  data/         presetDeeds.json · quotes.json
  tests/        mood · dates · reports · exports
firestore.rules · firestore.indexes.json · firebase.json · vercel.json · .env.example
```

---

## 1. Run it locally

Requires **Node.js 20.19+ or 22.12+**.

```bash
npm install
cp .env.example .env        # then fill in your Firebase keys (step 2)
npm run dev                 # http://localhost:5173
npm test                    # unit tests
npm run build               # production build in dist/
```

Without keys the app still opens and shows a friendly *“connect Firebase”* screen instead of crashing.

## 2. Set up Firebase (free Spark plan is enough)

1. Go to **[console.firebase.google.com](https://console.firebase.google.com)** → **Add project** (e.g. `mizan`). Google Analytics is optional.
2. **Register a web app**: Project overview → the **`</>`** (Web) icon → give it a nickname → *Register app*. Copy the `firebaseConfig` values into your `.env`:
   ```
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
   > The web config is **not a secret** (it ships to every browser). Security comes from the Firestore rules. We still keep `.env` out of Git so each environment has its own.
3. **Authentication** → *Get started* → **Sign-in method**: enable **Google** (choose a support email) and **Email/Password**.
4. **Firestore Database** → *Create database* → start in **production mode** → choose a location close to your users (for Bangladesh, `asia-south1` Mumbai or `asia-southeast1` Singapore). *The location can’t be changed later.*
5. **Deploy the security rules** (important — without them every read is denied):
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add            # pick your project, alias: default
   firebase deploy --only firestore:rules,firestore:indexes
   ```
   No CLI? Open Firestore → **Rules**, paste the contents of `firestore.rules`, and click **Publish**.
6. Restart `npm run dev`, open the app, and sign in. On first login Mizan creates your profile, default goals and preset deeds.

## 3. Put it on GitHub

```bash
git status                      # the repo is already initialised with a commit per phase
git log --oneline
```

**Optional — make the commits yours:** the history was created by Claude. To re-author every commit to your own Git identity before pushing:

```bash
git config user.name  "Your Name"
git config user.email "you@example.com"
git rebase --root --exec "git commit --amend --no-edit --reset-author"
```

Then create the GitHub repo and push — either with the GitHub CLI:

```bash
gh repo create mizan --private --source=. --remote=origin --push
```

…or create an empty repo at **github.com/new** (no README/license), then:

```bash
git remote add origin https://github.com/<your-username>/mizan.git
git push -u origin main
```

**Workflow from here:** create a branch per feature, use [Conventional Commits](https://www.conventionalcommits.org/), open a PR, merge into `main`:

```bash
git switch -c feat/bangla-language
# …work…
git commit -m "feat(i18n): add Bangla translations"
git push -u origin feat/bangla-language
```

## 4. Deploy on Vercel

> This project is deployed at **https://mizan-ochre-nu.vercel.app** — every push to `main` redeploys it automatically. The steps below are for setting up your own copy.

1. **[vercel.com/new](https://vercel.com/new)** → *Import Git Repository* → choose `mizan`. Vercel detects **Vite** (`npm run build`, output `dist`).
2. Expand **Environment Variables** and add the same six `VITE_FIREBASE_*` keys from your `.env` (for Production, Preview and Development).
3. Click **Deploy**. You’ll get a URL like `https://mizan-yourname.vercel.app`.
4. **Authorize the domain in Firebase**: Authentication → **Settings** → **Authorized domains** → *Add domain* → `mizan-yourname.vercel.app` (and any custom domain). Without this, Google sign-in fails with `auth/unauthorized-domain`.
5. Every `git push` to `main` now redeploys automatically. After changing env vars in Vercel, trigger a **Redeploy** (Vite bakes them in at build time).

`vercel.json` already handles SPA routing (refreshing `/app/reports` works), long-term caching for hashed assets, and security headers (`Cross-Origin-Opener-Policy: same-origin-allow-popups` keeps Google popup sign-in working).

---

## How the mood face works

All logic is in `src/lib/mood.js` (pure + unit tested):

```
goodProgress = min(goodPoints / targetGood, 1.5)
badPressure  = badPoints / max(badLimit, 1)
moodScore    = clamp(goodProgress − badPressure, −1, 1)
```

| Score | State |
| --- | --- |
| ≤ −0.6 | 😢 Very sad (tear) |
| −0.6 … −0.25 | 😞 Sad |
| −0.25 … 0 | 😟 Worried |
| 0 … 0.25 | 😐 Neutral — start of a period |
| 0.25 … 0.6 | 🙂 Content |
| 0.6 … 1 | 😄 Happy |
| ≥ 1 | 🤩 Radiant (goal met — golden glow + sparkles) |

`expressionFromScore()` turns the score into continuous parameters (mouth curve, brow tilt, eye openness, blush, skin tint, glow, tear). `FaceModel.jsx` eases the displayed score toward the real one every frame (`THREE.MathUtils.damp`), so expressions morph smoothly. The user chooses which goal period drives the face (Day / Week / Month / Year).

## Data model (Firestore)

```
users/{uid}                → displayName, email, photoURL, createdAt,
                             settings { theme, weekStart (6=Sat,0=Sun,1=Mon), timezone, faceDrivenBy },
                             categories [ ... ]
users/{uid}/deeds/{id}     → type 'good'|'bad', title, category, points 1–5, note,
                             dateKey 'YYYY-MM-DD' (user's timezone), createdAt, updatedAt
users/{uid}/goals/{period} → period, targetGood, badLimit, active, createdAt   (doc id = period)
users/{uid}/presets/{id}   → type, title, category, points
```

**Why `dateKey` strings?** A deed logged at 1 AM in Dhaka (UTC+6) is still the previous day in UTC. Converting once, at write time, to a local `YYYY-MM-DD` key means days are always grouped correctly, and range queries are simple string comparisons (no composite index needed).

**Reads:** the dashboard opens a single real-time listener covering every *active* goal period plus 90 days of history for the streak. Reports use one-time reads by `dateKey` range.

## Security & privacy

- `firestore.rules`: a user can only touch `users/{their uid}/**`. Every write is validated — allowed keys only, types, string lengths, `points` is an integer 1–5, `dateKey` format, one goal per period, `createdAt` can never be rewritten. Everything else is denied.
- No public data, no sharing — in keeping with the Islamic value of covering one’s faults.
- Settings → **Export all my data** (JSON) and **Delete my account and all data** (re-authenticates first, then deletes every document, then the account).

## Customise

- **Quran reminders:** `src/data/quotes.json` holds 14 verses about good and bad deeds (e.g. Al 'Imran 3:110, Az-Zalzalah 99:7–8, Hud 11:114, Al-An'am 6:160, Al-Anbiya 21:47). One shows per day; verses tagged `"theme": "hope"` (forgiveness and mercy) are shown when the mood face is sad. Arabic is the Tanzil Uthmani text (optional recitation/pause marks omitted for clean display); English is Marmaduke Pickthall's translation (1930, public domain). Each entry has `text`, `arabic`, `source`, `translation` and `theme` — add more only from a verified source, with the exact reference. The app never generates religious text.
- **Default presets & categories:** `src/data/presetDeeds.json`, `DEFAULT_CATEGORIES` / `DEFAULT_GOALS` in `src/firebase/db.js` (used for new accounts).
- **Colours & fonts:** the `@theme` block in `src/index.css` (navy `#0B1B2B`, emerald `#0F6B4F`, gold `#D4AF37`, ivory `#F8F4E8`).
- **Mood thresholds:** `src/lib/mood.js` (update the tests too).

## Testing

```bash
npm test
```

51 unit tests cover the mood engine, date keys/periods/Hijri formatting, report aggregation (totals, streaks, completion, categories, top deeds, trends) and the export helpers.

Manual checklist:

- [ ] Sign up with email, sign out, sign in again, reset password
- [ ] Sign in with Google (locally and on the Vercel URL)
- [ ] Log good deeds via presets → face moves Neutral → Content → Happy → Radiant, celebration appears once
- [ ] Log bad deeds → Worried → Sad → Very sad (tear)
- [ ] Delete a deed → Undo restores it; edit a deed
- [ ] Change goals; switch a goal off; change the period that drives the face
- [ ] Reports: each range, previous/next, custom range; export PDF and CSV; print
- [ ] Settings: theme, week start, timezone, presets, categories, export JSON
- [ ] Mobile layout; airplane mode → log a deed → back online → it syncs
- [ ] Delete account → all data gone

## Troubleshooting

| Problem | Fix |
| --- | --- |
| “Almost ready — connect Firebase” screen | `.env` (or Vercel env vars) missing → fill them in, restart / redeploy |
| `auth/unauthorized-domain` | Add the domain under Authentication → Settings → Authorized domains |
| “Couldn’t load your deeds … permission-denied” | Firestore rules not deployed — step 2.5 |
| Google popup closes / is blocked | Allow popups; on mobile the app falls back to a redirect |
| Vercel preview URLs can’t sign in with Google | Each preview has its own domain — add it, or test on the production URL |
| 404 on refresh at `/app/...` | Make sure `vercel.json` is committed (it rewrites to `index.html`) |

## Ideas for later

- Per-day summary documents to cut Firestore reads for heavy users
- Bangla / Arabic interface (i18n) and right-to-left layout
- PWA install + daily reminder notifications
- Per-category goals

---

Made with care. May it be a means of good. 🌙
