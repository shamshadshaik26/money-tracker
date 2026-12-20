# Money Tracker

A private desktop app for tracking your money. Nothing is sent anywhere: your data is one file on your computer. It works in rupees, dollars, euros and other currencies (Settings).

<p align="center">
  <img src="docs/demo.gif" alt="Money Tracker tour: Home, Compare, Goals, Auto-split and Holdings in the Ocean theme with the teal accent" width="860">
</p>

<p align="center"><sub>A quick tour of the app. All numbers are sample data.</sub></p>

<table>
  <tr>
    <td width="50%"><img src="docs/home.png" alt="Home screen"><br><sub>Home: income, spending and what is left</sub></td>
    <td width="50%"><img src="docs/goals.png" alt="Goals screen"><br><sub>Goals: savings buckets and progress</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/auto-split.png" alt="Auto-split screen"><br><sub>Auto-split: divide savings between goals</sub></td>
    <td width="50%"><img src="docs/holdings.png" alt="Holdings and net worth screen"><br><sub>Holdings and net worth</sub></td>
  </tr>
</table>

## Download and install

You do not need npm, Node.js or any coding tools. Open the **[Releases page](https://github.com/shamshadshaik26/money-tracker/releases/latest)** and download the file for your computer:

| Your computer | Download | Install |
| --- | --- | --- |
| Mac, Apple Silicon (M1 to M4) | `Money-Tracker-…-mac-arm64.dmg` | Open it and drag the app into Applications |
| Mac, Intel | `Money-Tracker-…-mac-x64.dmg` | Same as above |
| Windows | `Money-Tracker-…-windows-x64.exe` (installer) | Run it and follow the steps |
| Windows, no install | the file ending `portable` | Just run it |
| Linux | `Money-Tracker-…-linux-x64.AppImage` | `chmod +x` the file, then run it |
| Ubuntu or Debian | `Money-Tracker-…-linux-x64.deb` | Double-click, or `sudo apt install ./file.deb` |

Not sure which Mac you have? Apple menu, then **About This Mac**. If the chip says "Apple", pick arm64.

**The first time you open it**, your computer may warn you, because the app is not signed with a paid certificate:
- **Mac:** right-click the app, choose **Open**, then **Open** again. If it still refuses, go to **System Settings, Privacy and Security** and choose **Open Anyway**.
- **Windows:** when "Windows protected your PC" appears, click **More info**, then **Run anyway**.
- **Linux:** no warning.

Updating is the same: download the newer file and install it over the old one. Your data stays, because it is stored outside the app.

## What it does

- **Home:** income, spending, what is left over, monthly bars and spending by category, for any month or year.
- **Compare:** pick any months and see savings, category spending and what changed.
- **Goals:** savings buckets with targets, deadlines, "needs this much a month", and where each goal's money is held.
- **Auto-split:** set rules in priority order, then split any amount across your goals in one click.
- **Holdings:** enter stocks, EPF, PPF, funds and other holdings by hand. See net worth by month and what it is made of.
- **Your own lists:** add, rename and remove spending categories and places (Settings).
- **Themes:** Light, Sand, Ocean, Mint, Dark, Midnight, Forest, or match your system, plus six accent colours including green.

## What it does not do

Money Tracker only records numbers that you type in yourself.

- It does **not** connect to your bank accounts, cards, or investment apps (brokers, mutual fund apps, PF portals).
- It does **not** ask for any login, account number, card number or password. Please do not type them into the app.
- It does **not** deduct, move, send or invest any money. "Auto-split" only divides the figures inside the tracker.
- It does **not** send your data anywhere. There is no account, no cloud and no tracking, and the app makes no network requests. Your data is one file on your computer.

Because nothing is connected, the balances in the app are only as accurate as what you enter.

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
2. On the new laptop: install the app (see Download above), open Settings, then **Restore from backup** and choose the file.

Take a backup now and then. It is the only copy outside this computer.

## For developers

Only needed if you want to change the code or build it yourself. You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm start
```

### Build the apps

On your own computer (npm must work there):

```bash
npm install
npm run dist          # Mac: DMGs for Apple Silicon and Intel, in dist/
npm run dist:win      # Windows: installer and portable .exe (best run on Windows)
npm run dist:linux    # Linux: AppImage and deb (best run on Linux)
```

Or let GitHub build it. Push the contents of this folder to a repository (package.json must be at the repository root), then either run the **Build Money Tracker apps** workflow from the Actions tab, or push a version tag:

```bash
git tag v1.0.0
git push origin v1.0.0
```

It builds the Mac, Windows and Linux apps in parallel. The files appear as downloads on the run, and for tags they are attached to a Release.

## Project layout (for developers)

```
main.js          Electron main process: window, data file, daily backups
preload.js       the small, safe bridge between the window and main.js
renderer/        the interface (index.html, style.css, app.js), no network use
```

Contributions are welcome. Please do not commit personal data: `.gitignore` already skips backup files.

## Licence

MIT. Copyright (c) 2026 Shamshad Shaik. See the `LICENSE` file.
 