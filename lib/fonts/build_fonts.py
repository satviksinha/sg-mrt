"""Makes the sign fonts in this folder from Noto (SIL Open Font License 1.1). Run again when data/facts gains new names:
     python build_fonts.py <folder with the Noto variable fonts>
   StationSign-400/600  Noto Sans narrowed to the width measured on real signs (Exit Directory, Woodlands): stands in for Casey / Stroudley.
   StationName-650      the same, heavier, with stem tops cut round on the left as on the real station name boards: stands in for LTA Identity / Ocean Sans.
   StationHan-500, StationTamil-500  only the characters that the signs use.
   The OFL lets changed versions be shared when they keep the licence; Noto declares no reserved font name."""
import sys, json, glob, os, re
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as inst
from fontTools import subset
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
SRC, HERE = sys.argv[1], os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')

def rename(f, fam):
    for r in f['name'].names:
        if r.nameID in (1, 3, 4, 6, 16): r.string = fam.replace(' ', '') if r.nameID == 6 else fam
def cut(f, text, out):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; o.name_IDs = ['*']; o.hinting = False; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=sorted({ord(c) for c in text})); s.subset(f); f.flavor = 'woff2'; f.save(os.path.join(HERE, out)); print(out, os.path.getsize(os.path.join(HERE, out)))

def edit(f, name, fn):
    """fn(points) gets [(x, y, on)] per contour and returns the changed contour"""
    g = f['glyf'][name]
    if g.isComposite() or g.numberOfContours < 1: return
    c, ends, fl = g.getCoordinates(f['glyf']); a = 0; P = []; E = []; F = []
    for e in ends:
        r = fn([(c[i][0], c[i][1], fl[i] & 1) for i in range(a, e+1)]); a = e+1; P += [(round(x), round(y)) for x, y, _ in r]; F += [int(o) for *_, o in r]; E.append(len(P)-1)
    g.coordinates = GlyphCoordinates(P); g.endPtsOfContours = E; g.flags = type(g.flags)(F) if not isinstance(g.flags, bytes) else bytearray(F); g.program = None
    from fontTools.ttLib.tables.ttProgram import Program
    g.program = Program(); g.program.fromBytecode(b''); g.recalcBounds(f['glyf'])

def corner(con, x, y, new, tol=6):  # swap the square corner nearest x,y for the points in new, given in travel order top-right to bottom-left (or reversed)
    for i, (px, py, on) in enumerate(con):
        if on and abs(px-x) < tol and abs(py-y) < tol:
            nxt = con[(i+1) % len(con)]; n = new if abs(nxt[0]-px) < tol else new[::-1]  # leaving downwards: came along the top
            return con[:i]+n+con[i+1:]
    return con

LATIN = ''.join(map(chr, range(32, 127)))+'–—‘’“”…·•é£°ç©↑→↓←×'
def latin(w, wd, fam, out, spur=False):
    f = inst(TTFont(glob.glob(SRC+'/NotoSans*wdth*.ttf')[0]), {'wdth': wd, 'wght': w}); rename(f, fam)
    if spur:
        cm = f.getBestCmap(); gl = f['glyf']; st = 0
        lc = gl[cm[ord('l')]]; st = lc.xMax-lc.xMin
        for ch in 'KhlbkdıȷUu':
            n = cm.get(ord(ch)); g = gl[n]; pts = [p for p in zip(*g.getCoordinates(gl)[:1])] if False else list(g.getCoordinates(gl)[0])
            top = max(p[1] for p in pts); xs = sorted({p[0] for p in pts if abs(p[1]-top) < 4})
            x = xs[0] if ch not in 'Uud' else (xs[-2] if len(xs) > 1 else xs[0])
            if ch in 'Uu': x = max(q for q in xs if q < xs[-1]-st*.5)
            if ch in 'd': x = xs[0]
            edit(f, n, lambda con, x=x, top=top: corner(con, x, top, [(x+st*.92, top, 1), (x+st*.12, top-st*.12, 0), (x, top-st*.95, 1)]))
        for ch in 'PBDR':
            n = cm[ord(ch)]; g = gl[n]; x, top, t = g.xMin, g.yMax, st*.72
            edit(f, n, lambda con, x=x, top=top, t=t: corner(con, x, top, [(x-st*.12, top, 1), (x-st*.12, top-t, 1), (x+st*.5, top-t, 1), (x+st*.06, top-t-st*.1, 0), (x, top-t-st*.7, 1)]))
    cut(f, LATIN, out)

latin(400, 82, 'Station Sign', 'StationSign-400.woff2'); latin(600, 82, 'Station Sign', 'StationSign-600.woff2'); latin(650, 82, 'Station Name', 'StationName-650.woff2', True)
text = ''.join(open(p, encoding='utf8').read() for p in glob.glob(ROOT+'/data/facts/*.json')+glob.glob(ROOT+'/js/parts/sign*.js')+glob.glob(ROOT+'/js/parts/gates.js')+glob.glob(ROOT+'/js/parts/platform.js')+glob.glob(ROOT+'/js/parts/exits.js'))
han = ''.join(sorted(set(re.findall('[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]', text)))); tam = ''.join(sorted(set(re.findall('[\u0b80-\u0bff]', text))))+'\u200c\u200d \u25cc'
f = inst(TTFont(glob.glob(SRC+'/NotoSansSC*.ttf')[0]), {'wght': 500}); rename(f, 'Station Han'); cut(f, han, 'StationHan-500.woff2')
f = TTFont(glob.glob(SRC+'/NotoSansTamil*.ttf')[0]); f = inst(f, {a.axisTag: (500 if a.axisTag == 'wght' else 85) for a in f['fvar'].axes}); rename(f, 'Station Tamil'); cut(f, tam, 'StationTamil-500.woff2')
