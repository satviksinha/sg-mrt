"""One place for the page's scale: metres per degree of longitude and latitude at the origin (WGS84), the same as KX, KZ in js/core/math.js. x east, z south.
Every tool that turns longitude and latitude into page metres takes the numbers from here. The formula is checked on import."""
import math
LO, LA = 103.8198, 1.3521
MX, MY = 111288.5, 110575.5
_a, _e2 = 6378137.0, 0.00669437999014; _s = math.sin(math.radians(LA)); _w = 1-_e2*_s*_s
assert abs(math.radians(1)*_a*math.cos(math.radians(LA))/math.sqrt(_w)-MX) < 1 and abs(math.radians(1)*_a*(1-_e2)/_w**1.5-MY) < 1
def xz(lon, lat): return (lon-LO)*MX, -(lat-LA)*MY
