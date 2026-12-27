# Singapore's MRT in 3D

Every MRT and LRT line in Singapore at true scale, in the browser. Fly over the island, walk into any of the 187 stations, tap through the gates and ride the trains.

**Try it: https://sg-mrt-3d.vercel.app**

![The network over the island](preview.jpg)

Everything you see is drawn by code with [three.js](https://threejs.org). The page uses no photographs, scans or model files.

## Something is wrong at your station?

Quite likely. The tracks, exits and buildings come from map data, but few station depths and hardly any passages are published, so parts of many stations are estimates. If you use a station every day you know it better than this model does.

- **Tell us:** [report a mistake](../../issues/new/choose). You need no code, just the station and what is different.
- **Fix it:** [CONTRIBUTING.md](CONTRIBUTING.md) shows where things are and how to check a change.
- **Find something to do:** [docs/KNOWN-GAPS.md](docs/KNOWN-GAPS.md) lists what we already know is missing or guessed.

## Run it on your computer

You need Python 3 and a browser. There is nothing to install and no build step.

```bash
git clone https://github.com/satviksinha/sg-mrt.git
cd sg-mrt
python3 serve.py
```

Then open http://localhost:4190.

## What is where

| Folder | What is in it |
|---|---|
| `js/station` | plans a station (halls, stairs, gates, passages, exits) and draws it |
| `js/lines` | what is special about each station: colours, materials, layout, artworks |
| `js/parts` | gates, escalators, platform doors, signs, trains, entrances |
| `js/world` | the island, streets, tracks and tunnels |
| `js/app` | the page: map, walking, riding, passengers, sound |
| `data/facts` | what is known about each station, with sources |
| `data/network.json` | tracks, platforms and exits in metres |
| `tools` | builds the data and checks the model |
| `docs/notes` | how each part works and why it is the way it is |

## Licences

- Code: [MIT](LICENSE).
- Map data: Open Database License, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), with data from LTA and HDB (data.gov.sg) and Copernicus. Details in [data/LICENSE.md](data/LICENSE.md).
- three.js is MIT ([lib/LICENSE](lib/LICENSE)). The sign lettering is a changed cut of Noto Sans under the SIL Open Font License ([lib/fonts/OFL.txt](lib/fonts/OFL.txt)).
- The announcements are a computer voice. The two background recordings are CC0. See [credits.md](docs/notes/credits.md).

This is a personal project. It is not made or approved by the Land Transport Authority, SMRT or SBS Transit. Their names and marks belong to them.
