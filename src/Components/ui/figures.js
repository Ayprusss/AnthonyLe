// The drawings.
//
// Every project and hobby has a figure: a plain schematic of what it is
// (a ticket passing three agents, a contour map with pins, a storefront
// grid, a webcam frame with a detection box…). They are drawn in white
// on black into a small offscreen canvas and then read back as a grid of
// brightness values, which the inline frames (Halftone.js) and the
// ambient panel (WorkField.js) both render as dots. One drawing, two
// sizes, the same dot language as the music ring.
//
// Coordinates are in a 4:3 box whose height is 1: x runs 0…ASPECT and y
// runs 0…1. Alpha is brightness, so a fill at 0.4 becomes dots at 40%.

export const ASPECT = 4 / 3;

const ink = (c, a) => { c.fillStyle = `rgba(255,255,255,${a})`; c.strokeStyle = c.fillStyle; };
const dark = (c, a = 1) => { c.fillStyle = `rgba(0,0,0,${a})`; c.strokeStyle = c.fillStyle; };

const rect = (c, x, y, w, h, a) => { ink(c, a); c.fillRect(x, y, w, h); };

const frame = (c, x, y, w, h, lw, a) => {
    ink(c, a);
    c.lineWidth = lw;
    c.strokeRect(x, y, w, h);
};

const dot = (c, x, y, r, a) => {
    if (a === 0) dark(c); else ink(c, a);
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
};

const line = (c, pts, lw, a, dash) => {
    ink(c, a);
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.setLineDash(dash || []);
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
    c.setLineDash([]);
};

const poly = (c, pts, a) => {
    if (a === 0) dark(c); else ink(c, a);
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
};

// A fixed sequence, so a figure is the same drawing on every visit.
const seeded = (seed) => () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const FIGURES = {
    // A Jira ticket handed along planner → implementer → reviewer, with
    // the review's retry loop back to the implementer, over a prompt.
    gladius(c) {
        rect(c, 0.04, 0.3, 0.24, 0.4, 0.3);
        rect(c, 0.08, 0.38, 0.16, 0.035, 0.95);
        rect(c, 0.08, 0.47, 0.12, 0.035, 0.7);
        rect(c, 0.08, 0.56, 0.14, 0.035, 0.7);
        // Three agents with clear air between them, so they read as three.
        const nodes = [0.37, 0.65, 0.93];
        line(c, [[0.28, 0.5], [0.37, 0.5]], 0.022, 0.75);
        nodes.forEach((x, i) => {
            frame(c, x, 0.4, 0.19, 0.2, 0.026, 1);
            rect(c, x + 0.055, 0.455, 0.08, 0.09, [0.5, 0.72, 0.95][i]);
        });
        line(c, [[0.56, 0.5], [0.65, 0.5]], 0.022, 0.75);
        line(c, [[0.84, 0.5], [0.93, 0.5]], 0.022, 0.75);
        // The review's retry loop back to the implementer.
        ink(c, 0.6);
        c.lineWidth = 0.02;
        c.beginPath();
        c.moveTo(1.025, 0.39);
        c.quadraticCurveTo(0.9, 0.17, 0.745, 0.39);
        c.stroke();
        poly(c, [[0.715, 0.36], [0.775, 0.36], [0.745, 0.41]], 0.6);
        line(c, [[1.12, 0.5], [1.19, 0.5]], 0.022, 0.75);
        rect(c, 1.19, 0.44, 0.1, 0.12, 0.9);
        rect(c, 0.04, 0.8, 1.25, 0.09, 0.16);
        line(c, [[0.075, 0.82], [0.105, 0.845], [0.075, 0.87]], 0.016, 0.9);
        rect(c, 0.14, 0.835, 0.42, 0.02, 0.6);
        rect(c, 0.58, 0.818, 0.03, 0.054, 1);
    },

    // A contour map of crags with clustered points and one pin.
    crux(c) {
        const contour = (cx, cy, levels, step, phase) => {
            for (let l = 1; l <= levels; l++) {
                ink(c, 0.5);
                c.lineWidth = 0.02;
                c.beginPath();
                for (let k = 0; k <= 96; k++) {
                    const th = (k / 96) * Math.PI * 2;
                    const r = step * l * (1 + 0.17 * Math.sin(3 * th + l * 0.7 + phase) + 0.09 * Math.sin(5 * th + 1.3));
                    const x = cx + Math.cos(th) * r * 1.25;
                    const y = cy + Math.sin(th) * r;
                    if (k) c.lineTo(x, y); else c.moveTo(x, y);
                }
                c.stroke();
            }
        };
        contour(0.55, 0.54, 5, 0.066, 0);
        contour(1.08, 0.3, 3, 0.055, 1.7);
        const rnd = seeded(7);
        [[0.26, 0.28], [0.84, 0.74], [1.16, 0.66], [0.4, 0.82]].forEach(([cx, cy]) => {
            for (let i = 0; i < 9; i++) {
                dot(c, cx + (rnd() - 0.5) * 0.15, cy + (rnd() - 0.5) * 0.11, 0.012, 0.85);
            }
        });
        dot(c, 0.84, 0.74, 0.05, 1);
        dot(c, 0.84, 0.74, 0.022, 0);
        dot(c, 0.26, 0.28, 0.042, 1);
        dot(c, 0.26, 0.28, 0.018, 0);
        dot(c, 0.64, 0.4, 0.052, 1);
        poly(c, [[0.6, 0.43], [0.68, 0.43], [0.64, 0.53]], 1);
        dot(c, 0.64, 0.4, 0.02, 0);
    },

    // A storefront: header with a cart, a grid of six products.
    dejavu(c) {
        frame(c, 0.03, 0.05, 1.27, 0.9, 0.012, 0.5);
        rect(c, 0.03, 0.05, 1.27, 0.09, 0.25);
        rect(c, 0.07, 0.08, 0.14, 0.03, 1);
        [0.5, 0.62, 0.74].forEach((x) => rect(c, x, 0.085, 0.08, 0.02, 0.6));
        dot(c, 1.22, 0.095, 0.022, 1);
        const shades = [0.45, 0.62, 0.78, 0.56, 0.72, 0.5];
        [0.2, 0.57].forEach((y, r) => {
            [0.09, 0.49, 0.89].forEach((x, k) => {
                rect(c, x, y, 0.34, 0.24, shades[r * 3 + k]);
                rect(c, x, y + 0.265, 0.2, 0.022, 0.85);
                rect(c, x, y + 0.305, 0.09, 0.02, 0.5);
            });
        });
    },

    // A webcam frame: a hand making a sign, inside a detection box.
    'nine-vicious'(c) {
        frame(c, 0.04, 0.05, 1.25, 0.9, 0.012, 0.4);
        dot(c, 0.11, 0.12, 0.022, 1);
        rect(c, 0.15, 0.105, 0.08, 0.03, 0.6);
        rect(c, 0.55, 0.5, 0.26, 0.3, 0.8);
        rect(c, 0.6, 0.8, 0.16, 0.15, 0.7);
        line(c, [[0.6, 0.53], [0.53, 0.22]], 0.065, 0.8);
        line(c, [[0.73, 0.53], [0.81, 0.22]], 0.065, 0.8);
        line(c, [[0.78, 0.56], [0.84, 0.45]], 0.055, 0.8);
        line(c, [[0.56, 0.67], [0.46, 0.56]], 0.06, 0.8);
        const [x0, y0, x1, y1, L] = [0.4, 0.15, 1.0, 0.9, 0.09];
        [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(([x, y, dx, dy]) => {
            line(c, [[x + dx * L, y], [x, y], [x, y + dy * L]], 0.022, 1);
        });
        rect(c, 0.4, 0.075, 0.26, 0.055, 1);
    },

    // A garment, a chat bubble, a parcel on its way.
    ppp(c) {
        poly(c, [
            [0.36, 0.22], [0.2, 0.28], [0.1, 0.48], [0.2, 0.52], [0.22, 0.88],
            [0.62, 0.88], [0.64, 0.52], [0.74, 0.48], [0.64, 0.28], [0.48, 0.22], [0.42, 0.3],
        ], 0.7);
        [0.4, 0.52, 0.64, 0.76].forEach((y) => dot(c, 0.42, y, 0.013, 0));
        frame(c, 0.86, 0.16, 0.4, 0.26, 0.02, 1);
        poly(c, [[0.92, 0.42], [0.99, 0.42], [0.9, 0.5]], 1);
        [0.98, 1.06, 1.14].forEach((x) => dot(c, x, 0.29, 0.022, 1));
        line(c, [[0.68, 0.76], [0.95, 0.73]], 0.015, 0.8, [0.03, 0.03]);
        rect(c, 0.97, 0.62, 0.26, 0.22, 0.55);
        rect(c, 1.08, 0.62, 0.04, 0.22, 1);
    },

    // One page: a name, then four sections of lines.
    resume(c) {
        rect(c, 0.42, 0.04, 0.5, 0.92, 0.12);
        frame(c, 0.42, 0.04, 0.5, 0.92, 0.012, 0.55);
        rect(c, 0.47, 0.09, 0.24, 0.05, 1);
        rect(c, 0.47, 0.165, 0.34, 0.014, 0.5);
        for (let s = 0; s < 4; s++) {
            const y = 0.25 + s * 0.17;
            rect(c, 0.47, y, 0.14, 0.024, 0.9);
            for (let i = 0; i < 3; i++) rect(c, 0.47, y + 0.045 + i * 0.03, 0.4 - 0.06 * i, 0.012, 0.45);
        }
    },

    // An overhanging wall: scattered holds, one route picked out.
    climbing(c) {
        poly(c, [[0.18, 0.95], [0.3, 0.05], [1.1, 0.05], [1.2, 0.95]], 0.14);
        const rnd = seeded(11);
        for (let i = 0; i < 18; i++) {
            const y = 0.1 + rnd() * 0.8;
            const x = 0.3 + rnd() * 0.75;
            dot(c, x, y, 0.022 + rnd() * 0.022, 0.42);
        }
        [[0.55, 0.86], [0.63, 0.69], [0.52, 0.53], [0.67, 0.38], [0.6, 0.2]].forEach(([x, y], i) => {
            dot(c, x, y, i === 4 ? 0.06 : 0.045, 1);
        });
    },

    // A record under its tonearm.
    music(c) {
        for (let r = 0.14; r < 0.43; r += 0.03) {
            ink(c, 0.35);
            c.lineWidth = 0.009;
            c.beginPath();
            c.arc(0.62, 0.5, r, 0, Math.PI * 2);
            c.stroke();
        }
        ink(c, 0.75);
        c.lineWidth = 0.016;
        c.beginPath();
        c.arc(0.62, 0.5, 0.445, 0, Math.PI * 2);
        c.stroke();
        dot(c, 0.62, 0.5, 0.11, 0.85);
        dot(c, 0.62, 0.5, 0.016, 0);
        dot(c, 1.18, 0.14, 0.05, 0.7);
        line(c, [[1.18, 0.14], [1.1, 0.58]], 0.025, 1);
        rect(c, 1.05, 0.57, 0.08, 0.05, 1);
    },

    // A controller.
    gaming(c) {
        dot(c, 0.42, 0.58, 0.22, 0.65);
        dot(c, 0.92, 0.58, 0.22, 0.65);
        rect(c, 0.42, 0.4, 0.5, 0.36, 0.65);
        dark(c, 0.85);
        c.fillRect(0.33, 0.505, 0.17, 0.05);
        c.fillRect(0.39, 0.445, 0.05, 0.17);
        [[0.92, 0.46], [0.99, 0.53], [0.85, 0.53], [0.92, 0.6]].forEach(([x, y]) => dot(c, x, y, 0.03, 1));
        dot(c, 0.57, 0.67, 0.05, 0);
        dot(c, 0.77, 0.67, 0.05, 0);
        dot(c, 0.57, 0.67, 0.03, 0.9);
        dot(c, 0.77, 0.67, 0.03, 0.9);
    },

    // A coat on a hanger.
    fashion(c) {
        ink(c, 1);
        c.lineWidth = 0.02;
        c.beginPath();
        c.arc(0.67, 0.13, 0.05, Math.PI * 0.9, Math.PI * 2.25);
        c.stroke();
        line(c, [[0.67, 0.18], [0.67, 0.24]], 0.02, 1);
        line(c, [[0.67, 0.24], [0.3, 0.42], [1.04, 0.42], [0.67, 0.24]], 0.02, 1);
        poly(c, [[0.33, 0.44], [1.01, 0.44], [1.06, 0.93], [0.28, 0.93]], 0.6);
        dark(c, 0.9);
        c.lineWidth = 0.03;
        c.beginPath();
        c.moveTo(0.55, 0.44); c.lineTo(0.67, 0.7); c.lineTo(0.79, 0.44);
        c.stroke();
        dot(c, 0.67, 0.77, 0.016, 1);
        dot(c, 0.67, 0.85, 0.016, 1);
    },

    // A dumbbell.
    exercising(c) {
        rect(c, 0.22, 0.475, 0.89, 0.05, 0.75);
        rect(c, 0.26, 0.3, 0.08, 0.4, 1);
        rect(c, 0.36, 0.35, 0.06, 0.3, 0.8);
        rect(c, 0.99, 0.3, 0.08, 0.4, 1);
        rect(c, 0.91, 0.35, 0.06, 0.3, 0.8);
        rect(c, 0.44, 0.44, 0.03, 0.12, 0.6);
        rect(c, 0.86, 0.44, 0.03, 0.12, 0.6);
    },

    // Two peaks, a trail up the near one, the sun.
    hiking(c) {
        poly(c, [[0.1, 0.88], [0.55, 0.22], [1.0, 0.88]], 0.55);
        poly(c, [[0.7, 0.88], [1.0, 0.4], [1.3, 0.88]], 0.35);
        poly(c, [[0.55, 0.22], [0.47, 0.34], [0.52, 0.32], [0.56, 0.36], [0.6, 0.32], [0.63, 0.34]], 1);
        dot(c, 1.1, 0.18, 0.07, 0.85);
        line(c, [[0.2, 0.95], [0.45, 0.8], [0.38, 0.62], [0.52, 0.45], [0.55, 0.32]], 0.014, 1, [0.025, 0.025]);
    },
};

export const hasFigure = (id) => Object.prototype.hasOwnProperty.call(FIGURES, id);

// Draw figure `id` into `ctx` with its box's top-left at (x, y) and its
// height `h`, in the context's own units.
export const drawFigure = (ctx, id, x, y, h) => {
    const draw = FIGURES[id];
    if (!draw) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(h, h);
    draw(ctx);
    ctx.restore();
};

// Read figure `id` back as one brightness value (0…1) per cell of a
// cols × rows grid. `box` is where the figure sits, in cells: its left,
// its top and its height. Each cell is the mean of k × k samples, which
// is what gives a drawn edge its half-sized dots.
const cache = new Map();

export const sampleFigure = (id, cols, rows, box, k = 3) => {
    const key = `${id}:${cols}:${rows}:${box.x.toFixed(2)}:${box.y.toFixed(2)}:${box.h.toFixed(2)}`;
    if (cache.has(key)) return cache.get(key);

    const out = new Float32Array(cols * rows);
    const off = document.createElement('canvas');
    off.width = cols * k;
    off.height = rows * k;
    const c = off.getContext && off.getContext('2d', { willReadFrequently: true });
    if (!c) return out;

    c.fillStyle = '#000';
    c.fillRect(0, 0, off.width, off.height);
    drawFigure(c, id, box.x * k, box.y * k, box.h * k);

    const px = c.getImageData(0, 0, off.width, off.height).data;
    const row = off.width * 4;
    const norm = 1 / (k * k * 255);
    for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
            let sum = 0;
            for (let dy = 0; dy < k; dy++) {
                let p = (j * k + dy) * row + i * k * 4;
                for (let dx = 0; dx < k; dx++, p += 4) sum += px[p];
            }
            out[j * cols + i] = sum * norm;
        }
    }

    if (cache.size > 64) cache.clear();
    cache.set(key, out);
    return out;
};

// The 4:3 box that fits a cols × rows grid with `margin` cells clear on
// every side, centred.
export const fitBox = (cols, rows, margin = 1) => {
    const h = Math.max(1, Math.min(rows - margin * 2, (cols - margin * 2) / ASPECT));
    return { x: (cols - h * ASPECT) / 2, y: (rows - h) / 2, h };
};
