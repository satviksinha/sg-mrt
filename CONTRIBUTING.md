# Helping out

The aim is that every station feels right to somebody who uses it every day. Two ways to help.

## 1. Tell us what is wrong

[Open an issue](../../issues/new/choose) and say which station, where you stood and what is different. "After the gates at Dover, Exit A is on the right, not the left" is a very good report. So is "I checked Kovan and it all matches".

Photos help, but **only post photos you took yourself**. Please keep faces out of them.

## 2. Fix it

Run the page as in the [README](README.md), find the place, change it, run the checks, open a pull request.

### Where to change what

| What is wrong | Where to look |
|---|---|
| Colours, wall, floor or ceiling material, artwork | `js/lines/<line>*.js`, under the name of the station |
| Depth of the ticket hall, order of stairs and escalators, where the gates are | `options` in the same file |
| Passages, turns, line changes, where a door faces | `js/station/known.js` |
| An exit that leads into a mall, over a bridge or to a bus interchange | `js/station/exit-kinds.js` |
| Shape and colours of an entrance on the street | `js/parts/exit-info.js` |
| Names, places listed on exit signs, artwork titles | `data/facts/<line>.json` |
| Boards over the gates that point the wrong way | `ARROWS` in `js/station/dress.js` |
| Position of tracks, platforms and exits on the map | `tools/build_network.py`, which writes `data/network.json` |
| A road, building or path that is wrong or missing | [OpenStreetMap](https://www.openstreetmap.org) first, if it is wrong there too. Then tell us, and the map files get rebuilt |

The files of long lines are split by station (`te-a.js` to `te-d.js`). To find yours:

```bash
grep -rn "bedok-south" js/lines js/station js/parts
```

[docs/notes/stations.md](docs/notes/stations.md) explains every option. The lines in these files are long. Please leave the formatting of lines you do not change as it is, so that the difference stays easy to read.

These files are written by tools. Do not edit them by hand: `js/station/guides.js`, `js/station/exit-audit.js`, `js/station/places.js`, `js/world/pads.js`, `js/world/malls.js`, `js/world/services.js`, `data/network.json`, `data/island`, `data/street`, `data/locality`.

### Check your change

This one needs only Node 22 or newer and takes about 15 seconds. It also runs on every pull request.

```bash
node tools/check_plans.mjs
```

It must say `0 stations with faults`. The checks below walk through the real page, so they need `python3 serve.py` running and a small headless Chrome:

```bash
npx @puppeteer/browsers install chrome-headless-shell@stable --path ~/.cache/puppeteer
```

Then, with your station in place of `dover`:

| Command | What it answers |
|---|---|
| `node tools/directions.mjs dover` | Is there a signed way from every exit to every platform? Add `--write` when a way has changed |
| `node tools/stuck.mjs dover` | Can a visitor get stuck? |
| `node tools/ghosts.mjs dover` | Are there walls one can walk through? |
| `node tools/holes.mjs dover` | Are there holes in walls and floors? |
| `node tools/journey.mjs dover` | Does a whole trip work, street to train to street? |
| `node tools/sheet.mjs out.jpg dover` | Takes pictures of the station. Needs Pillow: `python3 -m venv .venv && .venv/bin/pip install pillow` |

`ghosts` and `holes` still list a few harmless spots at some stations, Dover among them. What matters is that your change adds none.

The headless checks have been used on a Mac so far. On Linux or Windows set `CHROME` to the path of `chrome-headless-shell` if it is not found, and please tell us how it went.

### What to put in the pull request

- What was wrong, and **how you know**: "I walk here every day" is fine, and so is a link.
- A picture before and after, if it can be seen.
- One station or one subject per pull request.

Merged changes go to the live site with its next update, not straight away.

## House rules

- **Do not guess.** If you are not sure, say so in the issue and leave the model as it is.
- **Do not add other people's material**: no photos, station maps, official fonts, logos or recorded announcements from operators, websites or videos. Looking at them to learn a fact is fine. Copying them into the project is not.
- Artworks are our own simple versions in the right place and colours, never a copy of the artist's work.
- Only public areas: nothing from staff rooms, control rooms or other places that are closed to passengers.
- Everything is drawn by code. Please no model or texture files.

What you send in is shared under the licences of the project: MIT for code and facts, the Open Database License for map data.
