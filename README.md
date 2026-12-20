# Money Tracker

A private desktop app for tracking money in rupees. Nothing is sent anywhere: your data is one file on your computer.

- **Overview:** income, spending, what is left over, monthly bars and spending by category, for any month or year.
- **Compare:** pick any months and see savings, category spending and what changed.
- **Goals:** savings buckets with targets, deadlines, "needs this much a month", and where each goal's money is held (bank, fixed deposit, mutual fund app, PPF and so on).
- **Auto-split:** set rules in priority order, then split any amount across your goals in one click.
- **Investments:** enter stocks, EPF, PPF and other holdings by hand. See net worth by month and what it is made of.
- **Themes:** Light, Sand, Ocean, Dark, Midnight, Forest, or match your system, plus five accent colours (Settings).

It tracks only. It does not connect to banks or brokers, and it does not move money.

## Run it

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm start
```

You can also open `renderer/index.html` in a browser. It then saves in that browser only, so use the backup button.

## Build the Mac app (DMG)

On a Mac where npm works:

```bash
npm install
npm run dist     # DMGs for Apple Silicon and Intel, in dist/
```

Or let GitHub build it. Push the contents of this folder to a repository (package.json must be at the repository root), then either run the **Build Money Tracker DMG** workflow from the Actions tab, or push a version tag:

```bash
git tag v1.0.0
git push origin v1.0.0
```

The DMGs appear as a downloadable artifact on the run, and are attached to the release for tags.
Windows and Linux builds are possible with `npm run dist:win` and `npm run dist:linux`.

The app is not signed, so the first time: right-click the app and choose Open.

## Where your data is

One file, `money-data.json`, in the app's user-data folder:

| System | Folder |
| --- | --- |
| Windows | `%APPDATA%\money-tracker` |
| macOS | `~/Library/Application Support/money-tracker` |
| Linux | `~/.config/money-tracker` |

The app also keeps a copy per day for the last 14 days in `auto-backups/` next to it.
Settings has **Show data file** to open the folder.

## Changing laptops

1. On the old laptop: Settings, then **Back up now**. Save the file somewhere safe (USB drive, cloud drive).
2. On the new laptop: install the app, open Settings, then **Restore from backup** and choose the file.

Take a backup now and then. It is the only copy outside this computer.

## Project layout

```
main.js          Electron main process: window, data file, daily backups
preload.js       the small, safe bridge between the window and main.js
renderer/        the interface (index.html, style.css, app.js), no network use
```

Contributions are welcome. Please do not commit personal data: `.gitignore` already skips backup files.

## Licence

MIT. Copyright (c) 2026 Shamshad Shaik. See the `LICENSE` file.
