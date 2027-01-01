import React, { useEffect, useRef, useState } from 'react';
import './ExperienceChart.css';

// The four internships on one time axis, drawn in the site's dots.
//
// The list under it says what each role was; this says what the list
// cannot: how the roles sit against each other in time, that they run
// back to back from 2023, and that the latest one is still going. Each
// role is a run of dots from its first month to its last; the current
// one thins out at its end, because it has not ended.
//
// It is an SVG laid out in pixels from its measured width, so the dots
// stay round at any size. The words in it are for the eye; the picture
// carries one plain-language name for screen readers.

const ROW = 40;        // px per role
const PITCH = 8;       // px between dots
const AXIS = 28;       // px for the year labels

const month = ([y, m]) => y * 12 + (m - 1);

const ExperienceChart = ({ roles, now = new Date() }) => {
    const ref = useRef(null);
    const [width, setWidth] = useState(0);

    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        const read = () => setWidth(Math.round(el.getBoundingClientRect().width));
        read();
        const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(read) : null;
        ro?.observe(el);
        return () => ro?.disconnect();
    }, []);

    const current = now.getFullYear() * 12 + now.getMonth();
    const first = Math.min(...roles.map((r) => month(r.start)));
    const from = Math.floor(first / 12) * 12 + 6;          // the July before the first role
    const to = Math.max(current, ...roles.map((r) => (r.end ? month(r.end) : current))) + 2;

    const label = `Timeline of four internships: ${roles
        .map((r) => `${r.company}, ${r.periodText}`)
        .join('; ')}.`;

    const narrow = width && width < 480;
    const labelW = narrow ? 0 : Math.min(160, Math.round(width * 0.24));
    const top = narrow ? 18 : 0;
    const rowH = narrow ? ROW + 14 : ROW;
    const height = roles.length * rowH + AXIS + top;
    const x0 = labelW;
    const span = Math.max(1, width - x0 - 18);   // room for the last year's label
    const xOf = (m) => x0 + ((m - from) / (to - from)) * span;

    const years = [];
    for (let y = Math.ceil(from / 12); y * 12 <= to; y++) years.push(y);

    return (
        <div className="exp-chart" ref={ref}>
            {width > 0 && (
                <svg
                    width={width}
                    height={height}
                    viewBox={`0 0 ${width} ${height}`}
                    role="img"
                    aria-label={label}
                >
                    {years.map((y) => {
                        const x = Math.round(xOf(y * 12)) + 0.5;
                        return (
                            <g key={y} className="exp-chart-year" aria-hidden="true">
                                <line x1={x} x2={x} y1={height - AXIS - 2} y2={height - AXIS + 6} />
                                <text x={x} y={height - 8} textAnchor="middle">{y}</text>
                            </g>
                        );
                    })}

                    {roles.map((r, i) => {
                        const y = i * rowH + rowH / 2 + (narrow ? 6 : 0);
                        const a = month(r.start);
                        const b = r.end ? month(r.end) + 1 : current + 1;
                        const xa = xOf(a);
                        const xb = xOf(b);
                        const n = Math.max(2, Math.floor((xb - xa) / PITCH) + 1);
                        const dots = [];
                        for (let k = 0; k < n; k++) {
                            // An ongoing role fades over its last six dots.
                            const tail = r.end ? 1 : Math.min(1, (n - k) / 6);
                            [-4, 4].forEach((dy) => dots.push(
                                <circle
                                    key={`${k}:${dy}`}
                                    cx={xa + k * PITCH + PITCH / 2}
                                    cy={y + dy}
                                    r={3.3}
                                    opacity={0.25 + 0.75 * tail}
                                />,
                            ));
                        }
                        return (
                            <g key={r.company + r.periodText} aria-hidden="true">
                                <text
                                    className="exp-chart-label"
                                    x={narrow ? xa : 0}
                                    y={narrow ? y - 12 : y + 4}
                                >
                                    {r.short}
                                </text>
                                <g className="exp-chart-run">{dots}</g>
                            </g>
                        );
                    })}
                </svg>
            )}
        </div>
    );
};

export default ExperienceChart;
