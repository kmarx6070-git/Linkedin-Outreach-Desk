# Outreach Desk (`v2.2.0`)

Outreach Desk is a **local-first LinkedIn outreach CRM and assisted-connect Chrome extension** (Manifest V3). It pairs a full-page browser CRM workspace with a floating Shadow DOM panel on LinkedIn profile pages (`https://www.linkedin.com/in/*`), helping you organize campaigns, draft personalized messages, track follow-ups, and work through connection queues without relying on any external backend or cloud database.

---

## Core Design Principles

- **Local-First & Zero Backend:** All prospect, company, template, and activity data stays in your browser (`localStorage` + `chrome.storage.local`) and optionally syncs directly to local JSON files/folders on your computer via the File System Access API.
- **Human-in-the-Loop by Default:**
  - Profile reading (`profile-parser.js`) is strictly read-only.
  - Message drafting (`Fill message box`) populates the LinkedIn message input or copies to clipboard—it **never** clicks Send on messages.
  - Connection requests (`Connect with note` / `Connect without note`) open the LinkedIn invite dialog, optionally fill a 200-character note, and highlight the **Send** button. The extension only clicks Send when you explicitly press **Send it for me**, or when you opt into an auto-send mode in the Connect Queue (behind a confirmation prompt).

---

## Features

### 1. Full CRM Workspace (`app.html` / `app.js`)
Click the extension toolbar icon to open the workspace, organized into the following views:
- **Today:** Daily action hub showing prospects to connect with, LinkedIn follow-ups due, Gmail follow-ups due, daily/weekly connection request counters, and the **Connect Queue** launcher.
- **Campaigns:** Organize outreach into isolated campaign subfolders (each with its own leads, companies, activity log, and rolling 7-day daily backups) while optionally sharing templates across campaigns.
- **People:** Searchable, filterable prospect directory (filter by funnel stage, country, list/tag, classification, or `New leads`) with inline stage updates, next-step hints, bulk paste import, and CSV export.
- **Companies:** Account-centric view grouping contacts by company, showing contacted/meeting/new counts, classification pills, vendor/tier details, and company notes.
- **Message Studio:** Draft messages from categorized playbooks and custom templates with live character counts, placeholder validation, and direct **Copy + Open LinkedIn** and **Log as sent** actions.
- **Dashboard:** Pipeline summary cards, stage breakdown bars, upcoming follow-ups due, company classifications, and a **Countries** grid displaying live local time and working-hours indicators (`09:00–18:00`, Mon–Fri).
- **Sales Funnel:** 11-column drag-and-drop Kanban board covering active stages from `New lead` through `Meeting booked` (out of 15 total lifecycle stages).
- **Activity Log:** Chronological audit trail of added prospects, stage changes, sent messages, scheduled follow-ups, replies, and logged emails, exportable as CSV.

### 2. LinkedIn In-Page Panel (`content.js` / `profile-parser.js`)
Injected into `https://www.linkedin.com/in/*` inside an isolated Shadow DOM (`#outreach-desk-panel`):
- **Profile Reader:** Extracts name, headline, job title, company, country, connection degree (`1st`/`2nd`/`3rd`), and connection status (`connected` / `pending` / `none`) from the main profile card (avoiding sidebar recommendation cards and detecting stale SPA transitions).
- **Fallback Tools:** Includes a **Paste profile text** mode if LinkedIn markup changes, plus **Copy what I see** to generate a structured diagnostic report.
- **Cross-Campaign Awareness:** Displays the active campaign badge and warns if the current LinkedIn profile already exists in another campaign.
- **Company & Classification Matching:** Matches profiles against existing CRM company records (normalizing legal suffixes like `Ltd`, `Inc`, `Pty Ltd`, `GmbH`, etc.) or infers one of 7 technology classifications from keywords.
- **Assisted Connect & Message Drafting:** Guides connection requests (including checking the `More` menu when `Connect` isn't a primary button), detects LinkedIn weekly invite limits, email-verification gates, personalised-note limits, and security checkpoints, and drafts/fills follow-up messages.

### 3. Background Auto-Connect, Classic Queue & Human-Like Pointer (`background.js` / `content.js` / `humanpointer.js`)
- **Background Auto-Connect (Default):** Runs from the **Today** tab inside a single inactive LinkedIn tab (`active: false`) so you can keep working in other tabs. Includes a one-click **Include connection note** toggle (**With Note** via your templates vs **Blank · No Note**), **Background · Dry run** verification mode, **Pause / Resume / Skip / Next now / Focus tab** controls, auto-expanded **Recent attempts** log with **Copy log**, and daily/weekly safety caps (`20/day`, `85/week`) + randomized delays & cooldown breaks.
- **Hybrid Click Escalation:** Tries silent DOM clicks first, retries native link activation (including re-opening `More` menus and handling `/preload/custom-invite/` flows), and falls back automatically to trusted `chrome.debugger` (`Emulation.setFocusEmulationEnabled` + `Input.dispatchMouseEvent`) when LinkedIn ignores synthetic clicks.
- **Classic Foreground Window Queue:** Switch the queue mode selector to **Foreground window (classic)** anytime to run the classic visible-window assisted panel queue (`Ask me each time`, `Prepare with a note`, `Prepare without a note`, `Send automatically, with a note`, `Send automatically, no note`).
- **Human-Like Pointer (`ODPointer`):** Uses Chrome's `debugger` API (`Input.dispatchMouseEvent`) to move along bowed cubic Bézier paths with minimum-jerk velocity profiles, Fitts's law timing, occasional slight overshoots, micro-jitter settle, hover dwell, and self-calibrating zoom/DPI correction when human pointer mode is active. *(Chrome displays a debugging banner while attached.)*

### 4. Import, Export & Gmail Integration
- **Zero-Dependency Importers:** Supports Outreach Desk `.json` backups (replace or merge with automatic pre-upload backup download), `.csv` files, and native `.xlsx` spreadsheets (parsed directly in-browser via `DecompressionStream("deflate-raw")`).
- **Smart Import Mapping:** Auto-detects Apollo exports, LinkedIn connection exports, and generic spreadsheets, mapping aliases, normalizing country names, cleaning company suffixes, and suggesting company classifications and outreach sequences.
- **Paste-a-List Importer:** Quickly import comma- or tab-separated lists of people or companies.
- **Gmail Drafts:** Opens pre-filled Gmail compose tabs (`mail.google.com/mail/?view=cm&...`) using email templates and tracks email follow-up stages (`Not emailed` → `Emailed` → `Follow-up 1 sent` → `Follow-up 2 sent` → `Replied` / `Bounced`).

---

## Installation

1. Clone or download this repository to your local machine.
2. Open `chrome://extensions` in **Google Chrome** (or Microsoft Edge / Brave).
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select the `outreach-desk-extension` folder.
5. On install, Outreach Desk opens `app.html` automatically. You can reopen it anytime by clicking the **Outreach Desk** icon in your browser toolbar.

---

## Architecture & File Overview

| File | Role |
| :--- | :--- |
| [manifest.json](manifest.json) | Manifest V3 configuration (`v2.2.0`), `storage`, `tabs`, `alarms`, `notifications`, & `debugger` permissions, service worker registration, and `linkedin.com` content script injection. |
| [background.js](background.js) | Service worker that opens `app.html`, runs the Background Connect queue coordinator (`chrome.alarms`, `tabs.onUpdated`, safety caps), manages `chrome.debugger` sessions (`od.bgTrustedClick` with Focus Emulation + `ODPointer` events), handles background sleep timers (`od.sleep`), and keeps queue tabs from being discarded (`od.keep`). |
| [humanpointer.js](humanpointer.js) | Pure-math `ODPointer` module generating minimum-jerk cubic Bézier cursor trajectories, Fitts's law durations, overshoot-and-correct paths, and randomized dwell/hold timings. |
| [app.html](app.html) | CRM workspace markup, embedded Inter fonts, inline styles, SVG icon symbols, views, and modals/drawers. |
| [shim.js](shim.js) | Storage synchronization bridge that intercepts `localStorage` writes to `outreachDesk.v2`, mirrors them to `chrome.storage.local`, notifies open CRM tabs via `outreach-external` events, and loads `app.js`. |
| [app.js](app.js) | Core CRM logic: state management, pipeline/Kanban views, built-in multi-segment playbooks & AI prompts, `.xlsx`/`.csv`/`.json` import & export, File System Access single-file & multi-campaign folder sync, Gmail helper, Background/Classic Connect Queue controls, With-Note/Blank toggle, and live `Recent attempts` / `Copy log`. |
| [profile-parser.js](profile-parser.js) | Pure-JS + DOM `ODParse` module (`v2.2.0`) for locating the LinkedIn top profile card, parsing DOM lines or pasted text, reconciling names/companies/countries, classifying companies, detecting duplicates, and building diagnostic reports. |
| [content.js](content.js) | LinkedIn profile overlay panel (`#outreach-desk-panel`), profile auto-reading, form creation, assisted Connect workflow, Connect Queue execution loop, message box insertion, and self-calibrating `ODPointer` click execution. |
| `icon16.png`, `icon32.png`, `icon48.png`, `icon128.png` | Extension toolbar and store icons. |

---

## Data Storage & Sync

Outreach Desk stores state under the following browser storage keys:

- **`outreachDesk.v2`** (`localStorage` & `chrome.storage.local`): Main workspace JSON (`leads`, `companies`, `activities`, `templates`, `settings`).
- **`outreachDesk.panel`** (`chrome.storage.local`): LinkedIn panel preferences (`lastList`, `autoRead`, `min`, `queueMode`, `delayMin`, `delayMax`, `humanPointer`, `runHidden`).
- **`outreachDesk.queue`** (`chrome.storage.local`): Active/halted Connect Queue state (`ids`, index `i`, `sent`, `skipped`, `delays`).
- **`outreachDesk.index` & `outreachDesk.active`** (`chrome.storage.local`): Lightweight slug index across campaigns so the LinkedIn panel can flag contacts in other campaigns.
- **IndexedDB (`outreachDesk.fs`)**: Persists File System Access API directory/file handles (`campRoot` or `fh`) across browser restarts.

### Campaign Folder Layout (Chromium File System Access API)
When you choose a Campaigns folder in Chrome, Edge, or Brave, Outreach Desk maintains:
```text
<Selected Campaigns Folder>/
├── _original/                  # Untouched snapshot created during initial migration
├── _shared/
│   └── templates.json          # Shared templates across campaigns (enabled by default)
└── <campaign-slug>/
    ├── campaign.json           # Campaign metadata (id, name, timestamps, archived flag)
    ├── data.json               # Campaign leads, companies, activities, templates, settings
    └── backups/
        └── data-YYYY-MM-DD.json # Automatic daily snapshots (retains latest 7 days)
```

---

## Template Placeholders

Templates in **Settings & templates** and **Message studio** support the following variables:

`{{firstName}}`, `{{lastName}}`, `{{fullName}}`, `{{company}}`, `{{role}}`, `{{country}}` (or `{{region}}`), `{{market}}` (country demonym, e.g., *Australian*), `{{trigger}}` (hook line), `{{area}}` (specific area), `{{sender}}`.

Built-in sequences cover 9 partner/technology segments (`msp`, `si`, `var`, `app`, `auto`, `data`, `sec`, `infra`, `work`), objection replies, discovery questions, hook lines, power lines, Gmail templates, and AI prompt templates.

---

## Permissions & Privacy

- **`storage`**: Persists CRM data, panel preferences, campaign index, and queue state locally via `chrome.storage.local`.
- **`tabs`, `alarms`, `notifications`**: Drives the Background Connect queue inside a single inactive LinkedIn tab, keeps queue timers reliable across MV3 service worker sleeps, and notifies on completion or safety halts.
- **`debugger`**: Used for **Human-like pointer** in foreground queues and as an automatic trusted-click fallback (`od.bgTrustedClick`) in Background Connect when LinkedIn ignores synthetic clicks. Can operate seamlessly alongside DOM clicks.
- **Host / Content Script (`https://www.linkedin.com/*`)**: Runs only on LinkedIn pages to render the panel on `/in/*` profile URLs.
- **External Network Calls:** Outreach Desk has no telemetry, analytics, or external API server. Opening LinkedIn profiles or Gmail compose URLs simply opens standard browser tabs.

---

*Not affiliated with LinkedIn.*
