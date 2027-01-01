import {
  SETTINGS,
  RAMP,
  RADIUS,
  ravenInk,
  glyphFor,
  spriteRows,
  createFlock,
  resizeFlock,
  scaleOf,
  ravenAt,
  tapFlock,
  stepFlock,
} from './ravens';

// The model behind the professional session's panel: one hand-made
// top-down raven and the flock it flies in. Nothing here touches a
// canvas, so it is all testable as plain numbers and strings.

const widthAt = (u, f = 1) => {
  let w = 0;
  for (let v = 0; v <= RADIUS + 2; v += 0.1) if (ravenInk(u, v, f) > 0) w = v;
  return w;
};

const reverse = (s) => s.split('').reverse().join('');

// One raven, mid-panel, flying due east with nothing left to chance.
const lone = (over = {}) => {
  const flock = createFlock(900, 900);
  const raven = flock.ravens[0];
  Object.assign(raven, { x: 450, y: 450, z: 1, heading: 0, fade: 1, scared: 0 }, over);
  flock.ravens = [raven];
  flock.bokeh = [];
  return { flock, raven };
};

const run = (flock, seconds, pointer) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) stepFlock(flock, 1 / 60, pointer);
};

describe('settings', () => {
  it('are hard-coded: the object cannot be changed at run time', () => {
    expect(Object.isFrozen(SETTINGS)).toBe(true);
  });

  it('keep a foreground blur layer and the trails on', () => {
    expect(SETTINGS.bokeh).toBeGreaterThan(0);
    expect(SETTINGS.trails).toBe(true);
  });
});

describe('the raven, seen from above', () => {
  it('is symmetric about its spine', () => {
    for (let u = -RADIUS; u <= RADIUS; u += 0.5) {
      for (let v = 0.25; v <= RADIUS; v += 0.5) {
        expect(ravenInk(u, -v, 0.8)).toBe(ravenInk(u, v, 0.8));
      }
    }
  });

  it('has a beak ahead of it and a tail behind', () => {
    expect(ravenInk(8, 0, 1)).toBeGreaterThan(0);
    expect(ravenInk(-8, 0, 1)).toBeGreaterThan(0);
    expect(ravenInk(RADIUS + 1, 0, 1)).toBe(0);
    expect(ravenInk(-RADIUS - 1, 0, 1)).toBe(0);
  });

  it('stays inside its own radius', () => {
    for (let a = 0; a < Math.PI * 2; a += 0.05) {
      const r = RADIUS + 0.01;
      expect(ravenInk(Math.cos(a) * r, Math.sin(a) * r, 1)).toBe(0);
    }
  });

  it('is widest across the wings, which close as they beat', () => {
    expect(widthAt(1, 1)).toBeGreaterThan(10);
    expect(widthAt(1, 1)).toBeGreaterThan(widthAt(6, 1) * 4);
    expect(widthAt(1, 0)).toBeLessThan(widthAt(1, 1) * 0.6);
  });

  it('has a beak narrower than its head', () => {
    expect(widthAt(8.4)).toBeLessThan(widthAt(5.7));
  });

  it('has the wedge tail that tells a raven from a crow', () => {
    // Widest partway down, narrower at the root and at the tip.
    expect(widthAt(-7)).toBeGreaterThan(widthAt(-4.6));
    expect(widthAt(-7)).toBeGreaterThan(widthAt(-8.9));
  });

  it('is inked heaviest on the body', () => {
    expect(ravenInk(0, 0, 1)).toBeGreaterThanOrEqual(ravenInk(1, 10, 1));
    expect(ravenInk(0, 0, 1)).toBeGreaterThan(ravenInk(8, 0, 1));
  });
});

describe('the ASCII', () => {
  it('maps heavier ink to a heavier character', () => {
    expect(glyphFor(0)).toBe(' ');
    expect(RAMP.indexOf(glyphFor(1))).toBeGreaterThan(RAMP.indexOf(glyphFor(0.3)));
    expect(glyphFor(1)).toBe(RAMP[RAMP.length - 1]);
  });

  it('draws the raven with characters from the ramp and nothing else', () => {
    const rows = spriteRows(1);
    const used = new Set(rows.join('').replace(/ /g, ''));
    expect(used.size).toBeGreaterThan(2);
    used.forEach((ch) => expect(RAMP).toContain(ch));
  });

  it('draws it top-down: every row reads the same in both directions', () => {
    const rows = spriteRows(1);
    expect(rows.length).toBeGreaterThan(10);
    rows.forEach((row) => expect(reverse(row)).toBe(row));
  });

  it('leads with the beak', () => {
    const inked = spriteRows(1).filter((row) => row.trim());
    const widest = Math.max(...inked.map((row) => row.trim().length));
    expect(inked[0].trim().length).toBeLessThanOrEqual(2);
    expect(widest).toBeGreaterThan(20);
  });
});

describe('the flock', () => {
  it('is sized to the panel, within fixed bounds', () => {
    const small = createFlock(300, 400);
    const large = createFlock(4000, 3000);
    expect(small.ravens).toHaveLength(SETTINGS.minCount);
    expect(large.ravens).toHaveLength(SETTINGS.maxCount);
  });

  it('keeps out-of-focus foreground ravens on their own layer', () => {
    const flock = createFlock(900, 900);
    expect(flock.bokeh).toHaveLength(SETTINGS.bokeh);
    flock.bokeh.forEach((b) => {
      expect(b.bokeh).toBe(true);
      expect(scaleOf(b)).toBeGreaterThan(Math.max(...flock.ravens.map(scaleOf)));
    });
    flock.ravens.forEach((r) => expect(r.bokeh).toBe(false));
  });

  it('follows the panel when it is resized', () => {
    const flock = createFlock(300, 400);
    resizeFlock(flock, 4000, 3000);
    expect(flock.ravens).toHaveLength(SETTINGS.maxCount);
    resizeFlock(flock, 300, 400);
    expect(flock.ravens).toHaveLength(SETTINGS.minCount);
    expect(flock.w).toBe(300);
  });

  it('flies each raven the way it is facing', () => {
    const { flock, raven } = lone();
    run(flock, 0.5);
    expect(raven.x).toBeGreaterThan(450);
  });

  it('brings a raven that leaves the panel back in on the far side', () => {
    const { flock, raven } = lone({ x: 900 + 2000 });
    stepFlock(flock, 1 / 60);
    expect(raven.x).toBeLessThan(0);
  });

  it('beats the wings', () => {
    // Seeded to start between soars: a soaring raven holds its wings still,
    // and a random seed could spend the whole run in one.
    const { flock, raven } = lone({ seed: Math.PI });
    flock.time = 0;
    const seen = new Set();
    for (let i = 0; i < 240; i++) {
      stepFlock(flock, 1 / 60);
      seen.add(raven.f.toFixed(1));
    }
    expect(seen.size).toBeGreaterThan(3);
  });
});

describe('clicking', () => {
  it('finds the raven under the pointer', () => {
    const { flock, raven } = lone();
    expect(ravenAt(flock, 450, 450)).toBe(raven);
    expect(ravenAt(flock, 40, 40)).toBeNull();
  });

  it('counts a click on a wing, not only on the body', () => {
    const { flock, raven } = lone();
    stepFlock(flock, 0);
    raven.f = 1;
    const reach = 8 * scaleOf(raven) * SETTINGS.cell;
    // Facing east, so the wings run north-south.
    expect(ravenAt(flock, 450 + scaleOf(raven) * SETTINGS.cell, 450 + reach)).toBe(raven);
  });

  it('moves the ravens when one of them is clicked', () => {
    const flock = createFlock(900, 900);
    const [hit, ...rest] = flock.ravens;
    Object.assign(hit, { x: 450, y: 450, fade: 1 });
    rest.forEach((r, i) => Object.assign(r, { x: 80 + i * 20, y: 820, fade: 1 }));

    expect(tapFlock(flock, 452, 450)).toBe(true);
    // The whole flock takes the alarm, the clicked bird hardest.
    flock.ravens.forEach((r) => expect(r.scared).toBeGreaterThan(0));
    rest.forEach((r) => expect(hit.scared).toBeGreaterThan(r.scared));
  });

  it('does nothing when the click lands on empty space', () => {
    const { flock, raven } = lone();
    expect(tapFlock(flock, 40, 40)).toBe(false);
    expect(raven.scared).toBe(0);
    expect(flock.ripples).toHaveLength(0);
  });

  it('does not count the blurred foreground ravens', () => {
    const flock = createFlock(900, 900);
    flock.ravens.forEach((r) => Object.assign(r, { x: 850, y: 850 }));
    Object.assign(flock.bokeh[0], { x: 200, y: 200, fade: 1 });
    expect(tapFlock(flock, 200, 200)).toBe(false);
  });

  it('sends a clicked raven away from the click', () => {
    const { flock, raven } = lone();
    // Clicked just ahead of centre while flying east: it should wheel
    // round and end up further west than it would have flown.
    const { flock: calmFlock, raven: calm } = lone();
    calm.seed = raven.seed;
    calm.baseOff = raven.baseOff;
    calm.speedMul = raven.speedMul;
    calm.phase = raven.phase;

    tapFlock(flock, 470, 450);
    expect(raven.scareX).toBeLessThan(0);
    run(flock, 1.5);
    run(calmFlock, 1.5);
    expect(raven.x).toBeLessThan(calm.x);
  });

  it('marks the click with a ripple, and the alarm passes', () => {
    const { flock, raven } = lone();
    tapFlock(flock, 450, 450);
    expect(flock.ripples).toHaveLength(1);
    run(flock, 3);
    expect(raven.scared).toBe(0);
    expect(flock.ripples).toHaveLength(0);
  });
});

describe('the pointer', () => {
  it('is given room: a raven steers away from a pointer beside it', () => {
    const { flock, raven } = lone();
    const { flock: calmFlock, raven: calm } = lone();
    calm.seed = raven.seed;
    calm.baseOff = raven.baseOff;
    calm.speedMul = raven.speedMul;
    calm.phase = raven.phase;

    // Pointer travelling alongside, just south of the bird.
    for (let i = 0; i < 60; i++) {
      stepFlock(flock, 1 / 60, { x: raven.x, y: raven.y + 30, active: true });
      stepFlock(calmFlock, 1 / 60, { x: 0, y: 0, active: false });
    }
    expect(raven.y).toBeLessThan(calm.y);
  });
});
