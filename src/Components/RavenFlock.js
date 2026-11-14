import React, { useEffect, useRef } from 'react';
import './RavenFlock.css';
import { clamp, fitCanvas, reducedMotion, smoothstep, token } from './ui/canvas';
import {
    SETTINGS, RAMP, TRAIL, RIPPLE, RADIUS,
    ravenInk, glyphIndex, hash2, scaleOf,
    createFlock, resizeFlock, stepFlock, tapFlock,
} from './ravens';

// The professional side's panel: ravens seen from above, crossing the
// empty half of the window, set in characters.
//
// ravens.js says what a raven is and how the flock behaves; this file
// only draws it. The panel is a grid of character cells. Each frame
// every bird is asked, cell by cell, how much ink it puts there, and the
// answer picks a glyph. Nearer birds overwrite farther ones, so the
// flock has depth without any blending.
//
// Two canvases. The first holds the flock. The second holds two much
// larger ravens drawn as plain blocks and blurred in CSS — birds too
// close to the lens to be in focus — which is what makes the sharp ones
// read as being at a distance.
//
// The pointer is read from `window`, because the panel never takes
// pointer events. Birds give the pointer room, and a click that lands on
// one scatters the flock.

const CELL = SETTINGS.cell;
const LEVELS = 8;                     // alpha steps; glyphs are set one step at a time
const GLYPHS = RAMP + TRAIL + RIPPLE; // every character the panel can set
const TRAIL_AT = RAMP.length;
const RIPPLE_AT = RAMP.length + TRAIL.length;
const TAU = Math.PI * 2;

const context = (canvas) =>
    (canvas && typeof canvas.getContext === 'function' && canvas.getContext('2d')) || null;

// clearX / clearY: the corner of the panel the name overhangs into,
// which the birds fade out of so they never sit behind the lettering.
const RavenFlock = ({ clearX = 0, clearY = 0 }) => {
    const worldRef = useRef(null);
    const bokehRef = useRef(null);
    const clearRef = useRef({ x: clearX, y: clearY });
    clearRef.current = { x: clearX, y: clearY };
    const rebuildRef = useRef(() => {});

    useEffect(() => { rebuildRef.current(); }, [clearX, clearY]);

    useEffect(() => {
        const canvas = worldRef.current;
        const ctx = context(canvas);
        // Both elements are held here rather than read back from the refs:
        // React clears a ref as soon as the element leaves the page, which
        // is before this effect is cleaned up, and the resize observer can
        // fire in that gap.
        const bokeh = bokehRef.current;
        const bctx = context(bokeh);
        if (!ctx) return undefined;

        const still = reducedMotion();

        let w = 0;
        let h = 0;
        let cols = 0;
        let rows = 0;
        let colour = '#000';
        let font = '';
        let flock = null;
        let built = false;

        // Per cell: how visible it may be (the fade beside the text and
        // out of the name's corner), what is set there this frame, and
        // what a passing tail left behind.
        let mask, cellA, cellCh, trailLife, trailCh;
        // Cells set this frame, so drawing never scans the whole grid.
        let filled;
        let count = 0;

        const pointer = { x: 0, y: 0, active: false };
        let last = 0;
        let raf = 0;

        const build = () => {
            ({ w, h } = fitCanvas(canvas, ctx));
            if (bctx) fitCanvas(bokeh, bctx);
            colour = token('--ink-max', '#000');
            font = `400 ${CELL + 1}px ${token('--font-mono', 'monospace')}`;

            cols = Math.ceil(w / CELL) + 1;
            rows = Math.ceil(h / CELL) + 1;
            const n = cols * rows;
            mask = new Float32Array(n);
            cellA = new Float32Array(n);
            cellCh = new Uint8Array(n);
            trailLife = new Float32Array(n);
            trailCh = new Uint8Array(n);
            filled = new Int32Array(n);

            const clear = clearRef.current;
            for (let j = 0; j < rows; j++) {
                const y = (j + 0.5) * CELL;
                for (let i = 0; i < cols; i++) {
                    const x = (i + 0.5) * CELL;
                    const underName = clear.x
                        ? (1 - smoothstep(clear.x * 0.5, clear.x + 60, x)) *
                          (1 - smoothstep(clear.y, clear.y + 80, y))
                        : 0;
                    // A soft edge on the text side, so a bird leaving
                    // the panel dissolves instead of being cut off.
                    mask[j * cols + i] = smoothstep(0, 72, x) * (1 - underName);
                }
            }

            flock = flock ? resizeFlock(flock, w, h) : createFlock(w, h);
            built = true;
        };

        const set = (idx, ch, a) => {
            if (cellA[idx] === 0) filled[count++] = idx;
            cellA[idx] = a;
            cellCh[idx] = ch;
        };

        // Ask the raven about every cell it could touch. `paint` is
        // called for each one that has ink.
        const sample = (e, paint) => {
            const k = scaleOf(e);
            const cx = e.x / CELL;
            const cy = e.y / CELL;
            const rad = RADIUS * k;
            const i0 = Math.max(0, Math.floor(cx - rad));
            const i1 = Math.min(cols - 1, Math.ceil(cx + rad));
            const j0 = Math.max(0, Math.floor(cy - rad));
            const j1 = Math.min(rows - 1, Math.ceil(cy + rad));
            const cs = Math.cos(e.heading) / k;
            const sn = Math.sin(e.heading) / k;
            for (let j = j0; j <= j1; j++) {
                const dy = j + 0.5 - cy;
                for (let i = i0; i <= i1; i++) {
                    const dx = i + 0.5 - cx;
                    const ink = ravenInk(dx * cs + dy * sn, -dx * sn + dy * cs, e.f);
                    if (ink > 0) paint(i, j, ink);
                }
            }
        };

        const leaveTrail = (e) => {
            if (e.fade < 0.5) return;
            const k = scaleOf(e);
            const i = Math.floor(e.x / CELL - Math.cos(e.heading) * 10 * k);
            const j = Math.floor(e.y / CELL - Math.sin(e.heading) * 10 * k);
            if (i < 0 || j < 0 || i >= cols || j >= rows) return;
            const idx = j * cols + i;
            if (idx === e.lastTrail) return;
            e.lastTrail = idx;
            if (Math.random() > 0.75) return;
            trailLife[idx] = 0.35 + 0.55 * e.z;
            trailCh[idx] = TRAIL_AT + ((Math.random() * TRAIL.length) | 0);
        };

        // One cell of a bird in the flock.
        let glyphA = 1;
        let glyphSeed = 0;
        const glyph = (i, j, ink) => {
            set(j * cols + i, glyphIndex(ink, hash2(i, j, glyphSeed)), glyphA);
        };

        // One cell of a foreground bird.
        let bokehFade = 1;
        const block = (i, j) => {
            const a = bokehFade * mask[j * cols + i];
            if (a < 0.04) return;
            bctx.globalAlpha = a;
            bctx.fillRect(i * CELL, j * CELL, CELL, CELL);
        };

        const draw = (dt) => {
            for (let m = 0; m < count; m++) cellA[filled[m]] = 0;
            count = 0;

            // Far to near, so the nearer bird is the one left standing
            // in any cell two of them share.
            const birds = flock.ravens.slice().sort((a, b) => a.z - b.z);
            for (const e of birds) {
                glyphA = e.fade * (0.38 + 0.62 * e.z);
                glyphSeed = e.seed;
                sample(e, glyph);
                if (SETTINGS.trails && !still) leaveTrail(e);
            }

            // Trails fade out underneath the birds.
            const decay = dt / SETTINGS.trailLife;
            for (let idx = 0; idx < trailLife.length; idx++) {
                const l = trailLife[idx];
                if (l <= 0) continue;
                trailLife[idx] = l - decay;
                if (l - decay > 0.02 && cellA[idx] === 0) set(idx, trailCh[idx], (l - decay) * 0.55);
            }

            // The click ripple: a ring of dots opening from the spot.
            for (const rp of flock.ripples) {
                const p = clamp(rp.age / rp.dur, 0, 1);
                const radius = 0.6 + rp.maxR * (1 - Math.pow(1 - p, 2.2));
                const alpha = Math.pow(1 - p, 1.3) * 0.8;
                const steps = Math.max(8, Math.ceil(TAU * radius * 1.15));
                for (let q = 0; q < steps; q++) {
                    const a = (q / steps) * TAU;
                    const i = Math.floor(rp.x / CELL + Math.cos(a) * radius);
                    const j = Math.floor(rp.y / CELL + Math.sin(a) * radius);
                    if (i < 0 || j < 0 || i >= cols || j >= rows) continue;
                    if (cellA[j * cols + i] === 0) set(j * cols + i, RIPPLE_AT, alpha);
                }
            }

            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = colour;
            ctx.font = font;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let l = 0; l < LEVELS; l++) {
                let open = false;
                for (let m = 0; m < count; m++) {
                    const idx = filled[m];
                    const a = cellA[idx] * mask[idx];
                    if (a < 0.04 || Math.min(LEVELS - 1, Math.floor(a * LEVELS)) !== l) continue;
                    if (!open) { ctx.globalAlpha = (l + 1) / LEVELS; open = true; }
                    ctx.fillText(
                        GLYPHS[cellCh[idx]],
                        ((idx % cols) + 0.5) * CELL,
                        (((idx / cols) | 0) + 0.5) * CELL
                    );
                }
            }
            ctx.globalAlpha = 1;

            // Out-of-focus foreground birds: solid cells, blurred by the
            // stylesheet. No glyphs — nothing would survive the blur.
            if (!bctx) return;
            bctx.clearRect(0, 0, w, h);
            bctx.fillStyle = colour;
            for (const e of flock.bokeh) {
                bokehFade = e.fade;
                sample(e, block);
            }
            bctx.globalAlpha = 1;
        };

        const frame = (now) => {
            if (!built) build();
            const dt = last ? Math.min(now - last, 50) / 1000 : 0;
            last = now;
            stepFlock(flock, dt, pointer);
            draw(dt);
            raf = requestAnimationFrame(frame);
        };

        const drawStill = () => {
            build();
            stepFlock(flock, 0);
            draw(0);
        };

        const place = (e) => {
            const r = canvas.getBoundingClientRect();
            const x = e.clientX - r.left;
            const y = e.clientY - r.top;
            return { x, y, inside: x >= 0 && x <= w && y >= 0 && y <= h };
        };
        const onMove = (e) => {
            const p = place(e);
            pointer.x = p.x;
            pointer.y = p.y;
            pointer.active = p.inside;
        };
        const onDown = (e) => {
            if (!built || (e.button && e.button !== 0)) return;
            const p = place(e);
            if (p.inside) tapFlock(flock, p.x, p.y);
        };
        const onOut = (e) => { if (!e.relatedTarget) pointer.active = false; };
        const onBlur = () => { pointer.active = false; };

        // Sizing waits a frame: the session attribute on <html> is set by
        // Home after this effect runs, and the colour has to be read after.
        rebuildRef.current = () => {
            // Leaving the session removes the canvas, which the observer
            // reports as one last resize. There is nothing left to size.
            if (!canvas.isConnected) return;
            if (still) drawStill();
            else if (built) build();
        };
        const ro = typeof ResizeObserver === 'function'
            ? new ResizeObserver(() => rebuildRef.current())
            : null;

        if (still) {
            raf = requestAnimationFrame(drawStill);
            // The still frame is drawn once, so it has to be drawn again
            // if the mono face arrives after it.
            document.fonts?.ready.then(() => rebuildRef.current());
        } else {
            raf = requestAnimationFrame(frame);
            window.addEventListener('pointermove', onMove, { passive: true });
            window.addEventListener('pointerdown', onDown, { passive: true });
            window.addEventListener('pointerout', onOut);
            window.addEventListener('blur', onBlur);
        }
        ro?.observe(canvas);

        return () => {
            cancelAnimationFrame(raf);
            ro?.disconnect();
            rebuildRef.current = () => {};
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerdown', onDown);
            window.removeEventListener('pointerout', onOut);
            window.removeEventListener('blur', onBlur);
        };
    }, []);

    return (
        <div className="raven-field">
            <canvas ref={worldRef} className="raven-flock" aria-hidden="true" />
            <canvas ref={bokehRef} className="raven-bokeh" aria-hidden="true" />
        </div>
    );
};

export default RavenFlock;
