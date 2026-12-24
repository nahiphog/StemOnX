# STEM on X: fastest-rising posts

A static snapshot dashboard of Mathematics, Science and Computer Science posts on X from the 24 hours to **24 Dec 2026, 8:32 AM MYT**. Posts are ranked by engagement velocity, with subject filters, a papers-and-repos toggle, search, and alternative sort orders.

The app does not call the X API. All figures, post text and links come from the embedded snapshot.

## What you can do

- Filter by subject: All, Math, Science, or Computer Science
- Limit the list to posts that link to a paper, arXiv preprint, journal article, or repository
- Search post text, authors, handles and links
- Sort by fastest rising (the default), most liked, most viewed, or latest
- Expand long posts with **Show more** / **Show less**

Velocity is calculated as:

```text
(likes + 2 × reposts + quotes + replies) ÷ hours since posting
```

Hours since posting are measured against the snapshot time, with a floor of 0.5 hours.

## Requirements

- Node.js 20 or later
- npm

## Install

```bash
npm install
```

## Run locally

```bash
npm run dev
```

Then open the URL printed in the terminal (usually `http://localhost:5173`).

## Build

```bash
npm run build
```

The production files are written to `dist/`. Preview that build with:

```bash
npm run preview
```

Because the build uses relative asset paths, `dist/` can be hosted from a subdirectory as well as from a site root.

## Where the data lives

| File | Contents |
| --- | --- |
| `src/data/posts.json` | The 25 posts in the snapshot: identifiers, authors, subjects, timestamps, metrics, text and links |
| `src/data/snapshot.ts` | Snapshot timestamp (`SNAPSHOT`) and the display label (`SNAPSHOT_LABEL`) |

To refresh the dashboard later, replace those files with a new snapshot. Keep the same JSON shape so the ranking, filters and formatting continue to work. The **Last updated** card currently shows the original page copy (`8:34 AM`, `23 Dec 2026 · MYT (UTC+8)`); update that string in `src/App.tsx` if you change the snapshot.

## Project layout

```text
.
├── index.html
├── package.json
├── src
│   ├── App.tsx          Dashboard UI, ranking and controls
│   ├── main.tsx         React entry point
│   ├── index.css        Page background, title and fonts
│   ├── types.ts         Post and link types
│   └── data
│       ├── posts.json   Embedded post snapshot
│       └── snapshot.ts  Snapshot time and label
└── vite.config.ts
```

## Licence

The dashboard code is yours to publish. Post text, names and metrics remain the property of their authors and of X.
