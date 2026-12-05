# FlowTrakka

FlowTrakka tracks the time you actively spend studying documents, with no manual timers. It works as a Chrome extension on desktop and as a web app on your phone.

**[Add it from the Chrome Web Store](https://chromewebstore.google.com/detail/flowtrakka-document-focus/bhbljihknmkdfmijnlhhodhngiibagka)** · [Use it on your phone](https://flowtrakka-pwa.vercel.app)

## Why It Exists

I built FlowTrakka because I loved the concept behind [WakaTime](https://wakatime.com), which tracks coding time automatically. So I thought: why not bring the same idea to studying and academic research?

## On Your Phone

The [FlowTrakka web app](https://flowtrakka-pwa.vercel.app) brings study tracking to mobile. It is an installable, offline-first PDF reader that saves to your device with IndexedDB first, and syncs study sessions when you are signed in and online. Its source is maintained separately; the sections below cover the Chrome extension in this repository.

## What the Extension Does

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
