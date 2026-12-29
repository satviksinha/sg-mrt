"""Sengkang's September 2024 platform enhancement: separate east/west berths.

Both loops use the same two physical tracks. SBS Transit's stopping-location
poster places West at the northern end (Compass Heights side = platform 1,
Compass One side = platform 2). Distances are inferred from two-car LRVs and
the intervening entrance core; the poster is not dimensioned.
Can be run independently on the generated network without the OSM cache.
"""
import json, math, pathlib

LENGTH = 68.0
BERTH = {"SE": -18.0, "SW": 18.0}
# The building of the LRT station (OpenStreetMap way 35091650) reaches from 8 m south-west to 63 m
# north-east of the middle of the North East Line platform; its island stands in the middle of that.
MIDDLE = 27.4

def apply_sengkang_stops(net):
    st = net["stations"]["sengkang"]
    for p in st["platforms"]:
        if p["line"] == "SK":
            p["length"] = LENGTH
            c, n = math.cos(st["yaw"]), math.sin(st["yaw"])
            across = -n*(p["x"]-st["x"])+c*(p["z"]-st["z"])
            p["x"], p["z"] = round(st["x"]+c*MIDDLE-n*across, 2), round(st["z"]+n*MIDDLE+c*across, 2)
    for path in net["lines"]["SK"]["paths"]:
        if path["id"] not in BERTH:
            continue
        platform = next(p for p in st["platforms"] if p["path"] == path["id"])
        dx, dz = math.cos(platform["yaw"]), math.sin(platform["yaw"])
        x, z = platform["x"] + dx * BERTH[path["id"]], platform["z"] + dz * BERTH[path["id"]]
        i = path["stations"].index("sengkang")
        for ti, track in enumerate(path["tracks"]):
            run = 0; best = (float("inf"), 0)
            for a, b in zip(track, track[1:]):
                u, v = b[0]-a[0], b[1]-a[1]
                ln = math.hypot(u, v)
                t = max(0, min(1, ((x-a[0])*u+(z-a[1])*v)/(ln*ln))) if ln else 0
                d = math.hypot(x-a[0]-t*u, z-a[1]-t*v)
                if d < best[0]:
                    best = d, run+t*ln
                run += ln
            path["stops"][ti][i] = round(best[1], 2)
    return net

if __name__ == "__main__":
    p = pathlib.Path(__file__).resolve().parents[1] / "data/network.json"
    net = apply_sengkang_stops(json.loads(p.read_text()))
    p.write_text(json.dumps(net, ensure_ascii=False, separators=(",", ":")))
