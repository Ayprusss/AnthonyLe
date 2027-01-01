import React, { useEffect, useRef, useCallback } from 'react';
import './Rail.css';

// The top bar and the section index.
//
// One bar, fixed, on the page margin: the name, the sections, the
// session control. On a desktop the index sits in the bar itself. Below
// 1040px six words and the session control no longer fit on one line,
// so the index lies at the top of the page instead and scrolls away with
// it, and the bar says which section you are in. Tapping that label
// brings the index back. Either way there is one bar on the screen,
// never a second strip riding under it, and never a menu that has to be
// opened first.

const SHORTCUTS = [
    { keys: '↑ ↓', action: 'Move between sections' },
    { keys: 'P',   action: 'Switch session' },
    { keys: '?',   action: 'Show this list' },
];

// Typing in the contact form must never be intercepted.
const isTyping = (el) =>
    !!el && (el.isContentEditable || !!el.closest('input, textarea, select'));

const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({
        behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
            ? 'auto' : 'smooth',
        block: 'start',
    });
};

const Rail = ({ theme, items, activeId, onSwitch }) => {
    const [helpOpen, setHelpOpen] = React.useState(false);
    const helpButtonRef = useRef(null);
    const helpCloseRef = useRef(null);

    const itemsRef = useRef(items);
    itemsRef.current = items;
    const activeRef = useRef(activeId);
    activeRef.current = activeId;

    const step = useCallback((delta) => {
        const ids = itemsRef.current.map((i) => i.id);
        const from = ids.indexOf(activeRef.current);
        const next = Math.min(Math.max((from < 0 ? 0 : from) + delta, 0), ids.length - 1);
        scrollToSection(ids[next]);
    }, []);

    // The keys are real, so they are bound to the same actions the
    // pointer has and nothing else.
    useEffect(() => {
        const onKey = (e) => {
            if (e.metaKey || e.ctrlKey || e.altKey) return;

            if (e.key === 'Escape' && helpOpen) {
                setHelpOpen(false);
                helpButtonRef.current?.focus();
                return;
            }
            if (isTyping(e.target)) return;

            if (e.key === 'ArrowDown')      { e.preventDefault(); step(1); }
            else if (e.key === 'ArrowUp')   { e.preventDefault(); step(-1); }
            else if (e.key === '?')         { e.preventDefault(); setHelpOpen(true); }
            else if (e.key.toLowerCase() === 'p') {
                e.preventDefault();
                onSwitch(theme === 'professional' ? 'personal' : 'professional');
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [step, onSwitch, theme, helpOpen]);

    useEffect(() => {
        if (helpOpen) helpCloseRef.current?.focus();
    }, [helpOpen]);

    const onNavClick = (e, id) => {
        e.preventDefault();
        scrollToSection(id);
    };

    // The name links to the top; the index lists the sections after it.
    const sections = items.filter((i) => i.id !== 'overview');
    const current = sections.find((i) => i.id === activeId);

    return (
        <>
            <header className="bar">
                <div className="bar-inner">
                    <a
                        className="bar-name"
                        href="#overview"
                        onClick={(e) => onNavClick(e, 'overview')}
                        aria-label={current ? `Anthony Le, back to the top` : undefined}
                    >
                        <span className="bar-name-full">Anthony Le</span>
                        {/* Narrow windows only: where you are, in place of
                            the name, once you have scrolled past the top. */}
                        <span className="bar-here" aria-hidden="true">
                            {current ? current.label : 'Anthony Le'}
                        </span>
                    </a>

                    <div className="bar-right">
                        {/* Both options stay visible and the current one is
                            filled in. A single toggle would show the state or
                            the affordance, never both. */}
                        <div className="seg" role="group" aria-label="Session">
                            <button
                                type="button"
                                className="seg-btn"
                                aria-pressed={theme === 'professional'}
                                onClick={() => onSwitch('professional')}
                            >
                                Professional
                            </button>
                            <button
                                type="button"
                                className="seg-btn"
                                aria-pressed={theme === 'personal'}
                                onClick={() => onSwitch('personal')}
                            >
                                Personal
                            </button>
                        </div>

                        <button
                            type="button"
                            className="bar-help"
                            ref={helpButtonRef}
                            onClick={() => setHelpOpen(true)}
                            aria-label="Keyboard shortcuts"
                        >
                            ?
                        </button>
                    </div>
                </div>
            </header>

            {/* A sibling of the bar rather than inside it: on a desktop
                CSS lays it into the bar, and on a narrow window it has to
                scroll away with the page, which a child of a fixed
                element cannot do. */}
            <nav className="rail" aria-label="Sections">
                <ul className="rail-list">
                    {sections.map(({ id, label }) => (
                        <li key={id}>
                            <a
                                href={`#${id}`}
                                className="rail-link"
                                aria-current={id === activeId ? 'true' : undefined}
                                onClick={(e) => onNavClick(e, id)}
                            >
                                {label}
                            </a>
                        </li>
                    ))}
                </ul>
            </nav>

            {helpOpen && (
                <div
                    className="help-scrim"
                    onClick={() => { setHelpOpen(false); helpButtonRef.current?.focus(); }}
                >
                    <div
                        className="help"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Keyboard shortcuts"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h2 className="help-title">Keyboard shortcuts</h2>
                        <dl className="help-list">
                            {SHORTCUTS.map(({ keys, action }) => (
                                <div className="help-row" key={keys}>
                                    <dt className="help-keys">{keys}</dt>
                                    <dd className="help-action">{action}</dd>
                                </div>
                            ))}
                        </dl>
                        <button
                            type="button"
                            className="btn btn-secondary help-close"
                            ref={helpCloseRef}
                            onClick={() => { setHelpOpen(false); helpButtonRef.current?.focus(); }}
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}
        </>
    );
};

export default Rail;
