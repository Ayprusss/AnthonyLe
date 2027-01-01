import React, { useEffect, useRef } from 'react';
import { fitCanvas, token } from './canvas';
import { fitBox, sampleFigure } from './figures';

// One figure from figures.js, drawn as a still halftone in a frame in
// the grid. Projects use it wherever the ambient panel is not there to
// draw them large; hobbies use it at every width.
//
// It is a picture with a name (role="img"), and the name says it is a
// drawing, so nobody takes it for a screenshot.

const LEVELS = 8;

const Halftone = ({ figure, label, spacing = 7, className = '' }) => {
    const ref = useRef(null);

    useEffect(() => {
        const canvas = ref.current;
        // No matchMedia means jsdom: there is nothing to draw on.
        if (!canvas || typeof window.matchMedia !== 'function') return undefined;
        const ctx = typeof canvas.getContext === 'function' && canvas.getContext('2d');
        if (!ctx) return undefined;

        let raf = 0;
        const draw = () => {
            raf = 0;
            const { w, h } = fitCanvas(canvas, ctx);
            const S = spacing;
            const cols = Math.floor(w / S);
            const rows = Math.floor(h / S);
            if (cols < 4 || rows < 4) return;
            const ox = (w - cols * S) / 2 + S / 2;
            const oy = (h - rows * S) / 2 + S / 2;
            const vals = sampleFigure(figure, cols, rows, fitBox(cols, rows, 1.5));

            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = token('--ink-max', '#000');
            const rMax = S * 0.5;
            for (let lv = 0; lv <= LEVELS; lv++) {
                ctx.globalAlpha = lv === 0 ? 0.28 : 0.45 + 0.55 * (lv / LEVELS);
                ctx.beginPath();
                for (let j = 0; j < rows; j++) {
                    for (let i = 0; i < cols; i++) {
                        const v = vals[j * cols + i];
                        const level = Math.round(v * LEVELS);
                        if (level !== lv) continue;
                        // Empty ground keeps a faint grid, so the frame
                        // reads as one surface rather than as loose shapes.
                        const r = lv === 0 ? 0.6 : Math.max(0.7, rMax * Math.sqrt(v));
                        const x = ox + i * S;
                        const y = oy + j * S;
                        ctx.moveTo(x + r, y);
                        ctx.arc(x, y, r, 0, Math.PI * 2);
                    }
                }
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        };

        // A frame after mount: Home sets data-theme in an effect that runs
        // after its children's, and the dots take that session's ink.
        const queue = () => { if (!raf) raf = requestAnimationFrame(draw); };
        queue();
        const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(queue) : null;
        ro?.observe(canvas);
        return () => { cancelAnimationFrame(raf); ro?.disconnect(); };
    }, [figure, spacing]);

    return (
        <figure className={`figure-frame ${className}`.trim()}>
            <canvas ref={ref} role="img" aria-label={label} />
        </figure>
    );
};

export default Halftone;
