# FlowTrakka

FlowTrakka is a Chrome extension that tracks the time you actively spend on documents, with no manual timers.

**[Add it from the Chrome Web Store](https://chromewebstore.google.com/detail/flowtrakka-document-focus/bhbljihknmkdfmijnlhhodhngiibagka)** · [Web app](https://flowtrakka-pwa.vercel.app)

## Why It Exists

Students and researchers rarely know how much real time goes into their reading and writing. Manual timers are easy to forget, and an open tab is not the same as focused work. FlowTrakka gives you a record of that time without asking you to start or stop anything.

## What It Does

- Detects PDFs, slides, documents and spreadsheets, including Google Docs, Slides, Sheets, Forms and Drive files, plus OneDrive and Office pages.
- Counts time while a supported document is active, and stops after 60 seconds without activity.
- Shows your daily totals, document library and insights in the popup.
- Lets you pause tracking and export your data as JSON.
- Offers an optional leaderboard, off by default.

## Privacy

Your tracking data is stored in your browser with `chrome.storage.local`. If you join the leaderboard, only aggregate statistics, your display name and a locally generated ID are shared. Document titles, URLs, contents and session history are not. See the [privacy policy](PRIVACY.md).

## How It Works

```mermaid
flowchart LR
    T[Chrome tabs, idle and alarm events] --> B[Background service worker]
    B <--> S[("chrome.storage.local")]
    S <--> P[React popup]
    P -- messages --> B
    B -- "opt-in aggregate stats" --> W[Cloudflare Worker]
    W <--> D[(D1 database)]
```

- **Local first.** Totals live in the browser, so tracking does not depend on the backend.
- **Built for Manifest V3.** Chrome can suspend the service worker, so tracking state is saved to storage and restored when a one-minute alarm or a browser event wakes it.
- **No page content access.** Documents are recognised from the tab's address, title and icon. This avoids reading file contents, but detection can miss sites it does not know.
- **A small serverless backend.** A Cloudflare Worker with D1 serves the leaderboard and website waitlist without a server to keep running.

## Tech Stack

| Layer     | Tools                                      |
| :-------- | :----------------------------------------- |
| Extension | JavaScript, React 18, Chrome Manifest V3   |
| Styling   | Tailwind CSS                               |
| Build     | Vite with CRXJS                            |
| Backend   | Cloudflare Workers and D1                  |

## Run It Locally

You need Node.js and npm. No API keys or `.env` file are needed to build the extension.

```bash
git clone https://github.com/DanonymousCoder/ktc-buildathon.git
cd ktc-buildathon
npm install
npm run build
```

Then load it in Chrome:

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and select the `dist` folder.
3. To track files on your computer, open the extension's details and enable **Allow access to file URLs**.

Manual test steps are in [QA.md](QA.md).

## Backend

The extension points to the hosted leaderboard by default. For backend work, run the local Node server:

```bash
npm run leaderboard:server   # http://localhost:8787
```

To use it, change the **Leaderboard API URL** in the extension's settings. To deploy your own Cloudflare Worker, follow [leaderboard-worker/README.md](leaderboard-worker/README.md).

## Project Layout

```text
background.js        Tracking engine (service worker)
src/                 React popup
manifest.json        Extension manifest
leaderboard-worker/  Cloudflare Worker and D1 schema
leaderboard-server/  Local Node backend
landing_page/        Website
```
