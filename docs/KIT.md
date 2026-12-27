# Building with the kit
Read js/core/kit.js (short) and js/parts/demo.lab.js (one of everything) first.

- `import { M, mat } from '../core/kit.js'`. M is the palette. `mat(M.granite, '#8a7f74', { size: [.9,.6], rough: .3 })` changes one. Colours are ordinary sRGB hex.
- A part is a plain function `part(k, spec)` that draws around local 0,0,0. The caller positions it: `k.at(x, y, z, yaw, () => part(k, spec))` or `k.push(...)`/`k.pop()`.
- Local x at yaw 0 is station +s, local z is station +t. yaw turns +x towards +z (same as DESIGN.md).
- Faces: corners anticlockwise seen from the visible side. `box` stands on y. `rbox`/`bevel` rounds edges: use bevels on anything a person can walk up to, they catch the light.
- `k.instance(key, x,y,z,yaw, buildFn)` for anything repeated (gates, benches, lamps, door leaves). buildFn runs once per key, so the key must include every option that changes the shape.
- `k.moving(buildFn, x,y,z,yaw)` returns an Object3D you animate inside `k.tick((dt, t, ctx) => ...)`. ctx.eye is the camera position. Many identical moving things: animate only those near ctx.eye.
- `k.sign(k.text.cell(key, w, h, draw), x,y,z, w,h, { yaw, glow, two, floor })` for anything drawn: signs, maps, art. draw(g, W, H) gets a 2D canvas. Read from +z at yaw 0. Same key = same picture, reused.
- `k.light(x,y,z,w,d)` ceiling fittings (drawn and light the room). `k.glow` lights without drawing.
- `k.floor(ring,y)`, `k.ramp(x0,z0,x1,z1,w,y0,y1,{carry})`, `k.solid(x,z,w,d,y0,y1,yaw)` make it walkable: every floor, stair and obstacle needs these.
- `k.mark(name, x,y,z,yaw,data)` leaves a named spot (a gate, a door) for people, camera and tests.
- `k.zone(id, {...})` is one lit space. Parts never create zones; the station builder does.
- Need something the kit lacks (a pattern, a helper)? Do not edit js/core. Message the lead (SendMessage to "main") with the exact need, and work around it meanwhile.
- Triangle budget: a whole station with everything under 1.5 million, one gate about 3 k, one escalator about 15 k.
- Same height surfaces flicker: lift floor markings 3 to 5 mm, never overlap two faces.

## Looking at your work
Start `python3 serve.py` first.
Write `js/parts/<name>.lab.js` exporting `build(kit, params, stage)`, `view`, and `inside = true` for indoor parts, then
  node tools/shot.mjs "lab.html?part=<name>" <your scratch folder>/out.jpg --cam x,y,z,yaw,pitch,fov --cam ...
Camera yaw 0 looks along -z, positive yaw turns left, pitch positive looks up. The tool prints page errors and exits 1 if there are any.
Look at every picture and compare it with photos of the real thing: wrong proportions, floating or sunk objects, inside-out faces, flicker, flat dead surfaces, unreadable or clipped text. Fix, then look again.
