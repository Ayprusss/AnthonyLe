import React, { useEffect, useRef, useState } from 'react';
import { clamp, fitCanvas, reducedMotion, smoothstep, token } from './ui/canvas';
import { ASPECT, sampleFigure } from './ui/figures';

// The professional side's panel: a halftone screen.
//
// A flat grid of dots whose sizes are a brightness field. At rest the
// field is a slow swell, and the pointer drags a wake through it (a
// damped wave equation on the same grid, read from the window because
// the canvas takes no pointer events).
//
// While Projects is being read, the screen draws the project in view:
// the dots sweep from left to right into that project's figure
// (ui/figures.js), the same left-to-right move as the session wipe, and
// sweep into the next one as the reader moves on. Past the section it
// settles back into the swell. It is the page's one held moment, and it
// is what puts the work itself on screen beside the words about it.

const S = 8;            // px between dots
const LEVELS = 10;      // alpha steps; dots are filled one step at a time
const SWEEP = 900;      // ms for a change to cross the panel
const STEP = 1 / 60;    // the ripple tank's fixed step, in seconds
const DAMPING = 0.965;
const REACH = 70;       // px of pointer influence
const TAU = Math.PI * 2;

// Which project the reader is on, if any: the last record in the list
// whose top has passed 55% of the window, while the list itself spans
// the middle of the window.
const readActive = () => {
    const list = document.querySelector('[data-figures]');
    if (!list) return null;
    const vh = window.innerHeight;
    const lr = list.getBoundingClientRect();
    if (lr.top > vh * 0.6 || lr.bottom < vh * 0.4) return null;
    const items = list.querySelectorAll('[data-figure]');
    let pick = null;
    items.forEach((el, i) => {
        if (!pick || el.getBoundingClientRect().top < vh * 0.55) {
            pick = { id: el.dataset.figure, title: el.dataset.title, note: el.dataset.note, index: i + 1, total: items.length };
        }
    });
    return pick;
};

// clearX / clearY: the corner of the panel the name overhangs into, as
// it sits with the page at the top. The dots keep out of it.
const WorkField = ({ clearX = 0, clearY = 0 }) => {
    const ref = useRef(null);
    const clearRef = useRef({ x: clearX, y: clearY });
    clearRef.current = { x: clearX, y: clearY };
    const [shown, setShown] = useState(null);
    const [box, setBox] = useState(null);

    useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas && typeof canvas.getContext === 'function' && canvas.getContext('2d');
        if (!ctx) return undefined;

        const still = reducedMotion();

        let w = 0, h = 0, cols = 0, rows = 0, n = 0;
        let ox = 0, oy = 0;
        let xn, yn, px, py, cur, prev, vals, from;
        let figBox = null;
        let colour = '#000';

        // The change in progress: from a frozen copy of what was on the
        // screen to a target ('rest' or a figure id).
        let target = 'rest';
        let sweepStart = -1;
        let lastKey = '';
        let lastCheck = -1;

        const pointer = { x: 0, y: 0, lastX: 0, lastY: 0, inside: false, fresh: true };
        let t = 0, acc = 0, last = 0, raf = 0, built = false;

        const build = () => {
            ({ w, h } = fitCanvas(canvas, ctx));
            colour = token('--ink-max', '#000');
            cols = Math.max(4, Math.floor(w / S));
            rows = Math.max(4, Math.floor(h / S));
            n = cols * rows;
            ox = (w - cols * S) / 2 + S / 2;
            oy = (h - rows * S) / 2 + S / 2;

            xn = new Float32Array(n); yn = new Float32Array(n);
            px = new Float32Array(n); py = new Float32Array(n);
            cur = new Float32Array(n); prev = new Float32Array(n);
            vals = new Float32Array(n); from = new Float32Array(n);
            for (let j = 0; j < rows; j++) {
                for (let i = 0; i < cols; i++) {
                    const k = j * cols + i;
                    px[k] = ox + i * S;
                    py[k] = oy + j * S;
                    xn[k] = i / (cols - 1);
                    yn[k] = j / (rows - 1);
                }
            }

            // The drawing's frame: as wide as the panel allows, a little
            // above centre, with room under it for the caption.
            const margin = clamp(w * 0.08, 24, 56);
            const bh = Math.min((w - margin * 2) / ASPECT, h * 0.56);
            const bw = bh * ASPECT;
            const bx = (w - bw) / 2;
            const by = h * 0.44 - bh / 2;
            figBox = {
                x: (bx - (ox - S / 2)) / S,
                y: (by - (oy - S / 2)) / S,
                h: bh / S,
            };
            setBox({ left: Math.round(bx), top: Math.round(by + bh + 20), width: Math.round(bw) });
            built = true;
        };

        const figure = (id) => sampleFigure(id, cols, rows, figBox);

        // The swell: two crossing waves, brighter toward the window's
        // lower corner, away from the text.
        const rest = (k) => {
            const x = xn[k], y = yn[k];
            const a = Math.sin(x * 5.2 + y * 2.1 + t * 0.55 + 1.2 * Math.sin(y * 3.3 - t * 0.35));
            const b = Math.sin(-x * 3.1 + y * 6.2 - t * 0.42);
            const s = 0.5 + 0.5 * (0.62 * a + 0.38 * b);
            const g = 0.3 + 0.7 * smoothstep(0, 1, y) * smoothstep(-0.2, 0.8, x);
            return 0.08 + 0.38 * g * s;
        };

        const valueOf = (key, k, fig) => {
            if (key === 'rest') return rest(k);
            const breath = 0.94 + 0.06 * Math.sin(t * 1.3 + xn[k] * 6 + yn[k] * 4);
            return 0.035 + 0.94 * fig[k] * breath;
        };

        const touch = () => {
            if (!pointer.inside) return;
            const speed = pointer.fresh ? 0 : Math.hypot(pointer.x - pointer.lastX, pointer.y - pointer.lastY);
            pointer.fresh = false;
            pointer.lastX = pointer.x;
            pointer.lastY = pointer.y;
            const push = Math.min(speed, 40) * 0.03;
            if (!push) return;
            const r2 = REACH * REACH;
            const i0 = Math.max(0, Math.floor((pointer.x - REACH - ox) / S));
            const i1 = Math.min(cols - 1, Math.ceil((pointer.x + REACH - ox) / S));
            const j0 = Math.max(0, Math.floor((pointer.y - REACH - oy) / S));
            const j1 = Math.min(rows - 1, Math.ceil((pointer.y + REACH - oy) / S));
            for (let j = j0; j <= j1; j++) {
                for (let i = i0; i <= i1; i++) {
                    const k = j * cols + i;
                    const dx = px[k] - pointer.x;
                    const dy = py[k] - pointer.y;
                    const d2 = dx * dx + dy * dy;
                    if (d2 >= r2) continue;
                    const q = 1 - Math.sqrt(d2) / REACH;
                    cur[k] += push * q * q;
                }
            }
        };

        const ripple = () => {
            for (let j = 1; j < rows - 1; j++) {
                let k = j * cols + 1;
                for (let i = 1; i < cols - 1; i++, k++) {
                    prev[k] = ((cur[k - 1] + cur[k + 1] + cur[k - cols] + cur[k + cols]) * 0.5 - prev[k]) * DAMPING;
                }
            }
            const swap = cur; cur = prev; prev = swap;
        };

        // Point the screen at what the reader is on. Only a change of
        // project starts a sweep.
        const check = (now) => {
            const active = readActive();
            const key = active ? active.id : 'rest';
            if (key === lastKey) return;
            lastKey = key;
            setShown(active);
            if (key === target && sweepStart < 0) return;
            from.set(vals);
            target = key;
            sweepStart = still ? -1 : now;
        };

        const compute = (now) => {
            const fig = target === 'rest' ? null : figure(target);
            const T = sweepStart < 0 ? 1 : clamp((now - sweepStart) / SWEEP, 0, 1);
            if (T >= 1) sweepStart = -1;

            const clear = clearRef.current;
            const cy = clear.y - window.scrollY;
            for (let k = 0; k < n; k++) {
                let v = valueOf(target, k, fig);
                if (T < 1) {
                    const local = smoothstep(0, 1, T * 1.45 - xn[k] * 0.45);
                    v = from[k] + (v - from[k]) * local;
                }
                v += cur[k] * 0.3;
                if (clear.x && cy > 0) {
                    const under = (1 - smoothstep(clear.x * 0.6, clear.x + 40, px[k])) *
                                  (1 - smoothstep(cy, cy + 60, py[k]));
                    v *= 1 - under;
                }
                vals[k] = v < 0 ? 0 : v > 1 ? 1 : v;
            }
        };

        const draw = () => {
            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = colour;
            const rMax = S * 0.5;
            // Level 0 is the screen itself: a faint grid wherever nothing
            // is drawn, so a figure stands on a surface, not in a void.
            for (let l = 0; l <= LEVELS; l++) {
                ctx.globalAlpha = l === 0 ? 0.22 : 0.3 + 0.7 * (l / LEVELS);
                ctx.beginPath();
                const lo = l === 0 ? -1 : (l - 0.5) / LEVELS;
                const hi = (l + 0.5) / LEVELS;
                for (let k = 0; k < n; k++) {
                    const v = vals[k];
                    if (v < lo || v >= hi) continue;
                    const r = Math.max(0.7, rMax * Math.sqrt(v));
                    ctx.moveTo(px[k] + r, py[k]);
                    ctx.arc(px[k], py[k], r, 0, TAU);
                }
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        };

        const frame = (now) => {
            if (!built) build();
            const dt = last ? Math.min(now - last, 50) / 1000 : 0;
            last = now;
            t += dt;
            if (now - lastCheck > 90) { lastCheck = now; check(now); }
            acc += dt;
            while (acc >= STEP) { touch(); ripple(); acc -= STEP; }
            compute(now);
            draw();
            raf = requestAnimationFrame(frame);
        };

        // Reduced motion: one still frame, redrawn only when the project
        // in view changes, with no sweep and no ripple.
        const drawStill = () => {
            raf = 0;
            if (!built) build();
            check(0);
            compute(0);
            draw();
        };
        const queueStill = () => { if (!raf) raf = requestAnimationFrame(drawStill); };

        const onMove = (e) => {
            const r = canvas.getBoundingClientRect();
            pointer.x = e.clientX - r.left;
            pointer.y = e.clientY - r.top;
            const inside = pointer.x >= 0 && pointer.x <= w && pointer.y >= 0 && pointer.y <= h;
            if (inside && !pointer.inside) pointer.fresh = true;
            pointer.inside = inside;
        };
        const onOut = (e) => { if (!e.relatedTarget) pointer.inside = false; };
        const onBlur = () => { pointer.inside = false; };

        // Sizing waits a frame: the session attribute on <html> is set by
        // Home after this effect runs, and the colour has to be read after.
        const ro = typeof ResizeObserver === 'function'
            ? new ResizeObserver(() => { built = false; if (still) queueStill(); })
            : null;

        if (still) {
            queueStill();
            window.addEventListener('scroll', queueStill, { passive: true });
        } else {
            raf = requestAnimationFrame(frame);
            window.addEventListener('pointermove', onMove, { passive: true });
            window.addEventListener('pointerout', onOut);
            window.addEventListener('blur', onBlur);
        }
        ro?.observe(canvas);

        return () => {
            cancelAnimationFrame(raf);
            ro?.disconnect();
            window.removeEventListener('scroll', queueStill);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerout', onOut);
            window.removeEventListener('blur', onBlur);
        };
    }, []);

    return (
        <>
            <canvas ref={ref} className="work-field" aria-hidden="true" />
            {/* The caption names what is drawn. It repeats the record
                beside it, so it is for the eye only. */}
            {box && (
                <p
                    className={`work-caption${shown ? ' is-shown' : ''}`}
                    style={{ left: box.left, top: box.top, width: box.width }}
                    aria-hidden="true"
                >
                    {shown && (
                        <>
                            <span className="work-caption-title">{shown.title}</span>
                            <span className="work-caption-note">{shown.note}</span>
                            <span className="work-caption-count">{shown.index} of {shown.total}</span>
                        </>
                    )}
                </p>
            )}
        </>
    );
};

export default WorkField;
