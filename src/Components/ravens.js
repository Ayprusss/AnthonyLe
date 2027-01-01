import { clamp } from './ui/canvas';

// The model behind the professional session's panel: one top-down raven
// and the flock it flies in. No canvas in here — RavenFlock.js draws
// what this file describes.
//
// The approach is the one the ASCII Animals new-tab extension uses
// (github.com/Pawan-webdeveloper/Ascii-Animals-extension, MIT): an
// animal is not a bitmap but a function. Ask it about a point in its own
// coordinates and it says how much ink is there; the renderer asks once
// per character cell, so the bird can face any way and be any size
// without a sprite sheet. The raven itself is ours — the extension has
// no corvids — and so is the choice to set every cell as a character:
// the site has no hue to tint solid cells with, so the weight of the
// glyph does the shading.

// Every knob the extension exposes in its Tweaks panel, fixed here.
// Change them in code; nothing reads them from storage.
export const SETTINGS = Object.freeze({
    cell: 10,            // px per character cell
    count: 12,           // ravens per 900 × 900px of panel…
    minCount: 5,        // …but never fewer
    maxCount: 9,        // …or more than this
    size: 0.85,         // overall scale
    depth: 0.6,         // how much smaller and fainter the far birds are
    speed: 7,           // cells per second, before depth and scale
    turn: 0.9,          // radians per second
    flap: 3.6,          // wingbeat rate, radians per second
    direction: 55,      // heading in degrees clockwise from north
    spread: 0.14,       // how far individuals stray from it
    sway: 0.5,          // how much each bird wanders as it goes
    trails: true,       // fading ASCII behind each tail
    trailLife: 1.1,     // seconds
    bokeh: 2,           // out-of-focus foreground ravens (the blur layer)
    bokehScale: 1.7,
    reach: 240,         // px a click carries at full strength
    alarm: 0.3,         // what the rest of the flock feels beyond that
    scare: 1,           // startle strength
    calm: 1.4,          // seconds for a startled bird to settle
    shy: 80,            // px of room the birds give the pointer
});

// Light to heavy. A cell's ink picks its character.
export const RAMP = '.:-=+*%#@';
export const TRAIL = "'`.";
export const RIPPLE = '·';

// The sprite's reach in its own units; nothing is inked past it.
export const RADIUS = 18;

const TAU = Math.PI * 2;
const sq = (x) => x * x;
const lerp = (a, b, t) => a + (b - a) * t;
const ell = (u, v, cu, cv, ru, rv) => sq((u - cu) / ru) + sq((v - cv) / rv);
const angleDiff = (a, b) => {
    let d = (a - b) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
};

// A stable 0…1 per cell, so a bird's texture doesn't boil.
export const hash2 = (i, j, s) => {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
};

/* ───────────────────────────────────────────────────────────────────
   The raven

   Sprite units: +u is the way the bird faces, v is across it. `f` is
   how far open the wings are, 0…1 — seen from above, a wingbeat is the
   span shortening and lengthening.

   What makes it a raven rather than a generic bird: a beak nearly as
   long as the head, a thick neck, broad wings with the wrist pushed
   forward and the primaries spread into fingers, and the wedge-shaped
   tail (a crow's is a fan).
   ─────────────────────────────────────────────────────────────────── */

export const ravenInk = (u, v, f = 1) => {
    const av = Math.abs(v);
    if (u > 9 || u < -9.2 || av > 17.2) return 0;

    // Beak: a heavy wedge. Horn, so lighter than the plumage.
    if (u > 7) return av < 0.15 + 0.95 * (1 - (u - 7) / 2) ? 0.6 : 0;

    // Head, and the shaggy neck behind it.
    if (ell(u, v, 5.9, 0, 1.6, 1.55) < 1) return 1;
    if (u > 3.6 && u <= 5.2 && av < 1.3) return 0.94;

    // Body: solid along the spine, a shade lighter at the flanks.
    const body = ell(u, v, 0.4, 0, 4.4, 2.4);
    if (body < 1) return body > 0.7 ? 0.84 : 1;

    // Tail: widens from the rump, then closes to a point.
    if (u <= -3) {
        const t = (-3 - u) / 6.2;
        const hw = t < 0.6 ? 1.2 + 2.1 * (t / 0.6) : 3.3 * (1 - (t - 0.6) / 0.4);
        if (av >= hw) return 0;
        return hw - av < 0.9 || t > 0.6 ? 0.66 : 0.86;
    }

    // Wings.
    const span = 3.6 + 12.4 * f;
    if (av < 1.2 || av >= 1.2 + span) return 0;
    const s = (av - 1.2) / span;                       // 0 shoulder, 1 tip
    // The wrist sits forward of the shoulder; past it the hand sweeps
    // back to the tip.
    const lead = s < 0.35
        ? 2.4 + 1.5 * Math.sin((s / 0.35) * Math.PI / 2)
        : 3.9 - 6.4 * Math.pow(s - 0.35, 1.6);
    const trail = -3 + 0.5 * s + (s > 0.6 ? 9 * sq(s - 0.6) : 0);
    if (u >= lead || u <= trail) return 0;

    const back = (u - trail) / (lead - trail);         // 0 trailing edge, 1 leading
    if (s > 0.7) {
        // The primaries: slots cut in from the tip, so the hand ends in
        // fingers instead of a paddle. The middle fingers are longest.
        if (Math.floor(u + 100.5) & 1) return 0;
        if (s > 1 - 0.35 * Math.abs(back - 0.55)) return 0;
        return 0.6 * (0.8 + 0.2 * f);
    }
    // A ragged trailing edge along the secondaries.
    if (u - trail < 0.7 && (Math.floor((av - 1.2) * 1.3) & 1)) return 0;

    // Lifted wings catch less light from above, so a beat reads as a
    // pulse of weight as well as of width.
    const lift = 0.8 + 0.2 * f;
    return (back > 0.6 ? 0.92 : 0.72) * lift;          // coverts : flight feathers
};

// How far open the wings are at a point in the beat. Skewed so the bird
// spends longer spread than folded.
export const wingOpen = (phase) => Math.pow(0.5 + 0.5 * Math.cos(phase), 0.8);

// Index into RAMP for an amount of ink, or -1 for none. `jitter` (0…1)
// nudges a cell a step either way so flat areas get some grain.
export const glyphIndex = (ink, jitter = 0.5) => {
    if (ink <= 0) return -1;
    const x = clamp(ink + (jitter - 0.5) * 0.14, 0, 1);
    return Math.min(RAMP.length - 1, Math.floor(x * RAMP.length - 1e-6));
};

export const glyphFor = (ink, jitter = 0.5) => {
    const i = glyphIndex(ink, jitter);
    return i < 0 ? ' ' : RAMP[i];
};

// The raven as text, beak up, one character per sprite unit. Not used
// by the renderer — it is here so the drawing can be read, and tested,
// without a canvas.
export const spriteRows = (f = 1) => {
    const rows = [];
    for (let u = RADIUS; u >= -RADIUS; u--) {
        let row = '';
        for (let v = -RADIUS; v <= RADIUS; v++) row += glyphFor(ravenInk(u, v, f));
        rows.push(row);
    }
    return rows;
};

/* ───────────────────────────────────────────────────────────────────
   The flock

   Positions are CSS pixels in the panel. Each bird has a depth `z`
   (0 far, 1 near) that sets its size, its speed and how dark it is
   drawn; the two `bokeh` birds sit in front of all of them and are
   drawn on their own blurred layer.
   ─────────────────────────────────────────────────────────────────── */

const DIR = ((SETTINGS.direction - 90) * Math.PI) / 180;
const rand = (a, b) => a + Math.random() * (b - a);

let seeds = 1;

export const scaleOf = (e) => {
    const far = 1 - SETTINGS.depth * 0.62;
    return SETTINGS.size * lerp(far, 1.12, e.z) * (e.bokeh ? SETTINGS.bokehScale : 1);
};

const makeRaven = (flock, bokeh = false) => {
    const baseOff = rand(-1, 1);
    const heading = DIR + baseOff * Math.PI * SETTINGS.spread * 0.35;
    const phase = rand(0, TAU);
    return {
        x: rand(0, flock.w),
        y: rand(0, flock.h),
        z: bokeh ? 1 : Math.pow(Math.random(), 0.85),
        seed: (Math.imul(seeds++, 2654435761) >>> 16) & 0xffff,
        phase,
        f: wingOpen(phase),
        rateMul: rand(0.85, 1.15),
        speedMul: rand(0.75, 1.25),
        baseOff,
        heading,
        fade: 1,
        bokeh,
        scared: 0,
        scareX: 0,
        scareY: 0,
        lastTrail: -1,
    };
};

const wanted = (w, h) =>
    clamp(Math.round((SETTINGS.count * w * h) / (900 * 900)), SETTINGS.minCount, SETTINGS.maxCount);

export const resizeFlock = (flock, w, h) => {
    flock.w = w;
    flock.h = h;
    const want = wanted(w, h);
    while (flock.ravens.length < want) {
        const e = makeRaven(flock);
        // Latecomers fade in rather than appearing mid-air.
        if (flock.time > 0) e.fade = 0;
        flock.ravens.push(e);
    }
    flock.ravens.length = want;
    while (flock.bokeh.length < SETTINGS.bokeh) flock.bokeh.push(makeRaven(flock, true));
    return flock;
};

export const createFlock = (w, h) =>
    resizeFlock({ w, h, time: 0, ravens: [], bokeh: [], ripples: [] }, w, h);

// The topmost raven with ink under the point, or null. A little slop
// around the body, because a moving bird is a small target.
export const ravenAt = (flock, x, y) => {
    let found = null;
    for (const e of flock.ravens) {
        if (found && e.z < found.z) continue;
        const k = scaleOf(e) * SETTINGS.cell;
        const dx = (x - e.x) / k;
        const dy = (y - e.y) / k;
        if (dx * dx + dy * dy > RADIUS * RADIUS) continue;
        const cs = Math.cos(e.heading);
        const sn = Math.sin(e.heading);
        const u = dx * cs + dy * sn;
        const v = -dx * sn + dy * cs;
        if (ravenInk(u, v, e.f) > 0 || ell(u, v, 0.4, 0, 5.2, 3) < 1) found = e;
    }
    return found;
};

// A click. If it lands on a raven the flock scatters from the spot —
// the nearest birds hardest, the rest taking the alarm from them — and
// a ripple marks where. A click on empty space is not ours and does
// nothing at all.
export const tapFlock = (flock, x, y) => {
    if (!ravenAt(flock, x, y)) return false;
    for (const e of flock.ravens) {
        const dx = e.x - x;
        const dy = e.y - y;
        const d = Math.hypot(dx, dy) || 1;
        const lim = SETTINGS.reach + RADIUS * scaleOf(e) * SETTINGS.cell;
        const s = d < lim ? 0.45 + 0.55 * (1 - d / lim) : SETTINGS.alarm;
        e.scared = Math.max(e.scared, s);
        e.scareX = dx / d;
        e.scareY = dy / d;
    }
    flock.ripples.push({ x, y, age: 0, dur: 0.75, maxR: (SETTINGS.reach / SETTINGS.cell) * 0.45 });
    if (flock.ripples.length > 12) flock.ripples.shift();
    return true;
};

// Advance everything by dt seconds. `pointer` is { x, y, active } in
// panel pixels, or nothing.
export const stepFlock = (flock, dt, pointer) => {
    flock.time += dt;
    const t = flock.time;
    const cell = SETTINGS.cell;

    for (const r of flock.ripples) r.age += dt;
    while (flock.ripples.length && flock.ripples[0].age > flock.ripples[0].dur) flock.ripples.shift();

    for (let n = 0; n < flock.ravens.length + flock.bokeh.length; n++) {
        const e = n < flock.ravens.length ? flock.ravens[n] : flock.bokeh[n - flock.ravens.length];

        e.fade = Math.min(1, e.fade + dt / 0.9);
        if (e.scared > 0) e.scared = Math.max(0, e.scared - dt / SETTINGS.calm);
        const scare = e.scared * SETTINGS.scare;

        // Ravens soar: every so often a bird stops beating and holds
        // its wings out. A startled one never does.
        const soar = scare > 0 ? 0 : clamp((Math.sin(t * 0.37 + e.seed) - 0.55) * 5, 0, 1);
        e.f = lerp(wingOpen(e.phase), 1, soar);
        e.phase += dt * SETTINGS.flap * e.rateMul * (1 - 0.7 * soar) * (1 + scare * 1.6);

        const wobble = 0.1 * Math.sin(t * 0.5 + e.seed * 2) + 0.05 * Math.sin(t * 1.1 + e.seed);
        const target = DIR + e.baseOff * Math.PI * SETTINGS.spread * 0.35 +
            wobble * (0.4 + SETTINGS.sway * 1.2);

        let dx = Math.cos(target);
        let dy = Math.sin(target);
        const k = scaleOf(e);
        const reach = RADIUS * k * cell;
        let boost = 1;
        let turnMul = 1;

        if (!e.bokeh) {
            // Keep off each other, among birds at a similar depth.
            for (const o of flock.ravens) {
                if (o === e || Math.abs(o.z - e.z) > 0.35) continue;
                const ox = e.x - o.x;
                const oy = e.y - o.y;
                const d = Math.hypot(ox, oy);
                const lim = (reach + RADIUS * scaleOf(o) * cell) * 0.75;
                if (d > 0 && d < lim) {
                    const w = (1 - d / lim) * 1.6;
                    dx += (ox / d) * w;
                    dy += (oy / d) * w;
                }
            }

            if (scare > 0) {
                dx += e.scareX * 7 * scare;
                dy += e.scareY * 7 * scare;
                boost *= 1 + 2.2 * scare;
                turnMul *= 1 + 4 * scare;
            }

            if (pointer && pointer.active) {
                const px = e.x - pointer.x;
                const py = e.y - pointer.y;
                const d = Math.hypot(px, py);
                const lim = reach * 0.6 + SETTINGS.shy;
                if (d > 0 && d < lim) {
                    const w = 1 - d / lim;
                    dx += (px / d) * w * 2.5;
                    dy += (py / d) * w * 2.5;
                    boost *= 1 + w * 0.9;
                    turnMul *= 1.8;
                }
            }
        }

        const turn = SETTINGS.turn * turnMul * dt;
        e.heading += clamp(angleDiff(Math.atan2(dy, dx), e.heading), -turn, turn);

        const parallax = e.bokeh ? 0.55 : 0.55 + 0.45 * e.z;
        const v = SETTINGS.speed * e.speedMul * parallax * boost * cell * k * 0.6;
        e.x += Math.cos(e.heading) * v * dt;
        e.y += Math.sin(e.heading) * v * dt;

        // Off one edge, back in at a fresh spot along the opposite one.
        const m = reach + 4 * cell;
        if (e.x < -m) { e.x = flock.w + m; e.y = rand(0, flock.h); }
        else if (e.x > flock.w + m) { e.x = -m; e.y = rand(0, flock.h); }
        if (e.y < -m) { e.y = flock.h + m; e.x = rand(0, flock.w); }
        else if (e.y > flock.h + m) { e.y = -m; e.x = rand(0, flock.w); }
    }
};
