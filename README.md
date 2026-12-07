# Life OS — All-in-One Daily Planner & Personal Operating System

![MERN Stack](https://img.shields.io/badge/Stack-MERN-18181B?style=flat-square)
![React](https://img.shields.io/badge/React-18%20%2B%20Vite-3B82F6?style=flat-square)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-22C55E?style=flat-square)
![Express](https://img.shields.io/badge/Express.js-4.x-F59E0B?style=flat-square)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-22C55E?style=flat-square)

A calm, warm-paper **All-in-One Life OS & Daily Planner** inspired by tactile analog planners, Linear, and Notion. Built as a clean **MERN monorepo** (`/client` and `/server`) with MongoDB persistence, full Dark Mode support, and five integrated personal management modules.

Each person can create an account and sign in. JWT-protected APIs keep planner data isolated per account, and the profile menu supports editing account details.

**Live app:** [life-tracker-web-ten.vercel.app](https://life-tracker-web-ten.vercel.app/)

---

## Key Features

1. **Today (3-Column Bento Command Center)**
   - Interactive 7-day week strip (`MON`–`SUN`) with week navigation and instant jump-to-today.
   - **Daily Schedule:** Chronological time-blocked tasks with completion badges and circular checkboxes.
   - **Trackers, Hydration & Mood:** Daily supplement/goal checklists, 8-glass interactive water tracker, and daily mood and energy logs.
   - **Coming Up & Reminders:** 7-day calendar lookahead and persistent carryover reminders.
2. **Calendar (Monthly Grid & Highlights)**
   - 7-column Monday-first monthly view with inline event pills, modal add/edit/delete, jump-to-Today shortcut, and a **This month's highlights** milestone bar.
3. **Money (Personal Finance & Bill Tracker)**
   - Indian rupee totals, a **Month / Week** toggle, hero balance card (`Left this month`), income breakdown, and a segmented cash-flow bar.
   - Quick spending logger, recurring bills checklist (bills count as spending only when marked paid), customizable monthly category budgets, and a downloadable PDF expenditure report for the selected month.
4. **Notebook (Rich-Text & Lined Journal)**
   - Page sidebar with preview snippets and a **ruled/lined paper** rich-text editor (`H1`, `H2`, `B`, `I`, `U`, bullet lists, checklists, undo/redo) with debounced MongoDB auto-save.
5. **Rules**
   - Personal principles and mindset anchors displayed as clean editable cards.

---

## Architecture

```mermaid
flowchart LR
    User[Browser UI<br/>React + Vite + Tailwind<br/>:5173] -->|Axios + CORS<br/>/api/*| API[Express.js REST API<br/>Node.js<br/>:5000]
    API -->|Mongoose ODM| DB[(MongoDB Atlas<br/>User + account-owned collections)]
```

### Monorepo Structure

```text
Life_tracker/
├── package.json                # Root monorepo scripts (concurrently dev, seed, build)
├── .env.example
├── .gitignore
├── README.md
├── server/                     # Backend (Node.js + Express + Mongoose)
│   ├── .env.example
│   ├── .env                    # Add MONGO_URI here
│   ├── server.js
│   ├── scripts/
│   │   ├── resetDatabase.js    # Clears records from active app collections
│   │   └── removeUnusedCollections.js
│   ├── config/db.js
│   ├── models/                 # User + account-owned Mongoose schemas
│   ├── controllers/            # REST business logic
│   └── routes/                 # /api/daily, /api/calendar, /api/finance, /api/notes, /api/lifestyle/rules
└── client/                     # Frontend (React + Vite + Tailwind + Lucide + Axios)
    ├── tailwind.config.js      # Warm Alabaster (#F5F2EB) & Dark (#121212) tokens
    ├── vite.config.js
    └── src/
        ├── services/api.js     # Axios client + live SyncContext interceptors
        ├── context/            # ThemeContext & SyncContext
        ├── components/         # Navbar, Card, PillButton, CircleCheckbox, Modal
        └── pages/              # Today, Calendar, Money, Notebook, Rules
```

---

## Local Setup

### 1. Prerequisites
- **Node.js** v18+ (tested on Node v26)
- **MongoDB Atlas** cluster (or local MongoDB instance)

### 2. Install Dependencies
From the root directory (`Life_tracker/`):

```bash
npm run install:all
```

### 3. Configure Environment Variables
Copy `server/.env.example` to `server/.env`, add your MongoDB driver connection URL, and replace `JWT_SECRET` with a private random value of at least 32 bytes:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/life_tracker?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
JWT_SECRET=<a-private-random-secret-at-least-32-bytes>
```

The API exposes public sign-up and sign-in endpoints. All planner data endpoints require a bearer token; every record is scoped to its account. Existing records created before accounts are not assigned to a new account. The server migrates the former global daily-log and Today-config indexes at startup so separate accounts can use the same dates/config keys.

### 4. Start with an empty database
The app does not load sample records. If you need to permanently clear existing application data:

```bash
npm run reset:data
```

This removes all records from the active collections while preserving their schemas and indexes. To also permanently drop leftover data in the retired `habits`, `groceryitems`, and `routinecycles` collections, run:

```bash
npm run cleanup:unused
```

This cleanup is not run automatically; it drops only those three collections from the database configured by `MONGO_URI`.

### 5. Run Both Servers Together
```bash
npm run dev
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000/api/health`

---

## REST API Reference

| Module | Endpoint | Methods | Description |
| :--- | :--- | :--- | :--- |
| **API root** | `/` | `GET` | API welcome response with health-check path |
| **Health** | `/api/health` | `GET` | Server + live MongoDB connection state |
| **Authentication** | `/api/auth/register`, `/api/auth/login` | `POST` | Create an account or receive a 7-day bearer token |
| **Profile** | `/api/auth/me` | `GET`, `PATCH` | Read or update the signed-in profile (password changes require the current password) |
| **Daily Log** | `/api/daily/:date` | `GET`, `PUT` | Fetch or update schedule, trackers, water, mood, energy |
| **Schedule** | `/api/daily/:date/schedule` | `POST`, `PATCH /:itemId/toggle`, `DELETE /:itemId` | Manage time-blocked schedule items |
| **Trackers** | `/api/daily/:date/trackers` | `POST`, `PATCH /:trackerId/toggle`, `DELETE /:trackerId` | Manage daily supplement/goal trackers |
| **Reminders** | `/api/daily/reminders` | `GET`, `POST`, `PATCH /:id/toggle`, `DELETE /:id` | Persistent carryover reminders |
| **Calendar** | `/api/calendar` | `GET`, `POST`, `PUT /:id`, `DELETE /:id` | Monthly events & highlights |
| **Finance** | `/api/finance` | `GET` | Monthly/weekly cash-flow, categories & weekly chart |
| **Transactions & Bills** | `/api/finance/transactions`, `/api/finance/bills` | Transactions: `POST`, `DELETE /:id`; bills: `POST`, `PATCH /:id/toggle` | Log expenses/income and toggle recurring bills |
| **Notebook** | `/api/notes` | `GET`, `POST`, `PUT /:id`, `DELETE /:id` | Rich-text journal pages with auto-save |
| **Lifestyle Rules** | `/api/lifestyle/rules` | `GET`, `POST`, `PUT /:id`, `DELETE /:id` | Personal principles and mindset anchors |
