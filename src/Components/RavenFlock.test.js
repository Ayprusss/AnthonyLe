import React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import RavenFlock from './RavenFlock';
import { RAMP, SETTINGS } from './ravens';

// jsdom has no canvas, so the 2D context is a recording stand-in, and
// animation frames are queued and run by hand. Everything is a plain
// function: CRA resets jest.fn implementations before each test.

const fakeContext = (calls) => ({
  setTransform() {},
  clearRect() { calls.clears += 1; },
  fillRect() { calls.rects += 1; },
  fillText(ch) { calls.text.push(ch); },
  font: '',
  fillStyle: '',
  globalAlpha: 1,
  textAlign: '',
  textBaseline: '',
});

const media = (reduced) => (query) => ({
  matches: reduced && query.includes('reduced-motion'),
  media: query,
  addEventListener() {},
  removeEventListener() {},
});

describe('RavenFlock', () => {
  let original;
  let calls;
  let frames;
  let listening;

  const flush = (now) => {
    const due = frames.splice(0);
    due.forEach((cb) => cb(now));
  };

  beforeEach(() => {
    calls = { clears: 0, rects: 0, text: [] };
    frames = [];
    listening = new Set();
    original = {
      getContext: HTMLCanvasElement.prototype.getContext,
      rect: HTMLCanvasElement.prototype.getBoundingClientRect,
      raf: window.requestAnimationFrame,
      caf: window.cancelAnimationFrame,
      add: window.addEventListener,
      remove: window.removeEventListener,
    };
    const ctx = fakeContext(calls);
    HTMLCanvasElement.prototype.getContext = () => ctx;
    HTMLCanvasElement.prototype.getBoundingClientRect = () => ({
      left: 0, top: 0, right: 700, bottom: 800, width: 700, height: 800,
    });
    window.requestAnimationFrame = (cb) => frames.push(cb);
    window.cancelAnimationFrame = () => { frames.length = 0; };
    window.addEventListener = function add(type, ...rest) {
      listening.add(type);
      return original.add.call(this, type, ...rest);
    };
    window.removeEventListener = function remove(type, ...rest) {
      listening.delete(type);
      return original.remove.call(this, type, ...rest);
    };
  });

  afterEach(() => {
    HTMLCanvasElement.prototype.getContext = original.getContext;
    HTMLCanvasElement.prototype.getBoundingClientRect = original.rect;
    window.requestAnimationFrame = original.raf;
    window.cancelAnimationFrame = original.caf;
    window.addEventListener = original.add;
    window.removeEventListener = original.remove;
    delete window.matchMedia;
  });

  it('renders the flock and a separate foreground layer for the blur', () => {
    const { container } = render(<RavenFlock />);
    const world = container.querySelector('canvas.raven-flock');
    const bokeh = container.querySelector('canvas.raven-bokeh');
    expect(world).toBeInTheDocument();
    expect(bokeh).toBeInTheDocument();
    // The blurred layer is in front.
    expect(world.compareDocumentPosition(bokeh) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('is decoration: hidden from assistive technology', () => {
    const { container } = render(<RavenFlock />);
    container.querySelectorAll('canvas').forEach((c) => {
      expect(c).toHaveAttribute('aria-hidden', 'true');
    });
  });

  it('renders without a 2D context', () => {
    HTMLCanvasElement.prototype.getContext = () => null;
    const { container } = render(<RavenFlock />);
    expect(container.querySelector('canvas.raven-flock')).toBeInTheDocument();
    expect(frames).toHaveLength(0);
  });

  it('draws the ravens as ASCII, and the foreground as blocks to be blurred', () => {
    render(<RavenFlock />);
    flush(16);
    flush(32);
    expect(calls.text.length).toBeGreaterThan(50);
    const body = calls.text.filter((ch) => RAMP.includes(ch));
    expect(body.length).toBeGreaterThan(calls.text.length * 0.8);
    expect(calls.rects).toBeGreaterThan(0);
  });

  it('keeps animating, and answers to the pointer and to clicks', () => {
    render(<RavenFlock />);
    flush(16);
    expect(frames).toHaveLength(1);
    expect(listening).toContain('pointermove');
    expect(listening).toContain('pointerdown');
  });

  it('lets go of the window when it unmounts', () => {
    const { unmount } = render(<RavenFlock />);
    flush(16);
    unmount();
    expect(listening).not.toContain('pointermove');
    expect(listening).not.toContain('pointerdown');
    expect(frames).toHaveLength(0);
  });

  it('ignores a resize reported after it has left the page', () => {
    // Switching session removes the canvases, and the browser reports
    // that to the resize observer before the effect is cleaned up.
    const observers = [];
    window.ResizeObserver = function ResizeObserver(cb) {
      observers.push(cb);
      this.observe = () => {};
      this.disconnect = () => {};
    };
    try {
      const { container, unmount } = render(<RavenFlock />);
      flush(16);
      const field = container.querySelector('.raven-field');
      field.remove();
      expect(() => observers.forEach((cb) => cb([]))).not.toThrow();
      container.appendChild(field);
      unmount();
    } finally {
      delete window.ResizeObserver;
    }
  });

  it('draws one still frame for reduced motion and ignores the pointer', () => {
    window.matchMedia = media(true);
    render(<RavenFlock />);
    flush(16);
    expect(calls.text.length).toBeGreaterThan(50);
    expect(frames).toHaveLength(0);
    expect(listening).not.toContain('pointermove');
    expect(listening).not.toContain('pointerdown');
  });

  it('keeps the name’s corner clear', () => {
    // A clear zone covering the whole panel leaves nothing to draw.
    render(<RavenFlock clearX={5000} clearY={5000} />);
    flush(16);
    flush(32);
    expect(calls.text).toHaveLength(0);
    expect(calls.rects).toBe(0);
    expect(SETTINGS.cell).toBeGreaterThan(0);
  });
});
