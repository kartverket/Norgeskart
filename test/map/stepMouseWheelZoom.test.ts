import { Map, MapBrowserEvent, View } from 'ol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StepMouseWheelZoom } from '../../src/map/stepMouseWheelZoom';

type WheelInput = {
  time: number;
  deltaY: number;
  wheelDeltaY?: number;
  deltaMode?: number;
};

const START_ZOOM = 5;

const notches = (count: number, gap: number): WheelInput[] =>
  Array.from({ length: count }, (_, i) => ({
    time: i * gap,
    deltaY: 100,
    wheelDeltaY: -120,
  }));

// Two-finger swipe: ramps up, then macOS momentum decays every frame.
const trackpadSwipe = (): WheelInput[] =>
  Array.from({ length: 70 }, (_, i) => {
    const deltaY = Math.round(i < 8 ? 3 + i * 6 : 45 * Math.exp(-(i - 8) / 14));
    return { time: i * 16, deltaY, wheelDeltaY: -3 * deltaY };
  }).filter(({ deltaY }) => deltaY !== 0);

const levelsZoomedOut = (inputs: WheelInput[], settleTime = 2000) => {
  const view = new View({
    center: [0, 0],
    zoom: START_ZOOM,
    minZoom: 0,
    maxZoom: 20,
    constrainResolution: true,
    smoothResolutionConstraint: false,
  });
  const map = {
    getView: () => view,
    getCoordinateFromPixel: () => [0, 0],
    render: () => {},
  } as unknown as Map;
  const interaction = new StepMouseWheelZoom();
  interaction.setMap(map);

  let elapsed = 0;
  inputs.forEach(({ time, deltaY, wheelDeltaY, deltaMode = 0 }) => {
    vi.advanceTimersByTime(time - elapsed);
    elapsed = time;
    interaction.handleEvent({
      type: 'wheel',
      map,
      pixel: [0, 0],
      originalEvent: {
        deltaY,
        wheelDeltaY,
        deltaMode,
        ctrlKey: false,
        preventDefault: () => {},
      },
    } as unknown as MapBrowserEvent);
  });
  vi.advanceTimersByTime(settleTime);
  return START_ZOOM - (view.getZoom() ?? NaN);
};

describe('StepMouseWheelZoom', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: [
        'Date',
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
      ],
    });
    vi.stubGlobal('WheelEvent', {
      DOM_DELTA_PIXEL: 0,
      DOM_DELTA_LINE: 1,
      DOM_DELTA_PAGE: 2,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('zooms one level for a single mouse wheel notch', () => {
    expect(levelsZoomedOut(notches(1, 0))).toBeCloseTo(1);
  });

  it('starts zooming within a couple of frames of the first notch', () => {
    expect(levelsZoomedOut(notches(1, 0), 35)).toBeGreaterThan(0);
  });

  it('does not drop the second of two quick notches', () => {
    expect(levelsZoomedOut(notches(2, 30))).toBeCloseTo(2);
  });

  it('follows the latest direction when the wheel is reversed', () => {
    const [first, second] = notches(2, 30);
    expect(
      levelsZoomedOut([first, { ...second, deltaY: -100, wheelDeltaY: 120 }]),
    ).toBeCloseTo(0);
  });

  it('does not lose steps when no frames are rendered in between', () => {
    vi.stubGlobal('requestAnimationFrame', (callback: () => void) =>
      setTimeout(callback, 120),
    );
    vi.stubGlobal('cancelAnimationFrame', clearTimeout);
    expect(levelsZoomedOut(notches(4, 90))).toBeCloseTo(4);
  });

  it('keeps zooming while the mouse wheel is spun quickly', () => {
    expect(levelsZoomedOut(notches(10, 30))).toBeGreaterThanOrEqual(4);
  });

  it('does not stall when the browser merges two notches', () => {
    const inputs = notches(10, 40);
    inputs[1] = { ...inputs[1], deltaY: 200, wheelDeltaY: -240 };
    expect(levelsZoomedOut(inputs)).toBeGreaterThanOrEqual(4);
  });

  it('handles line based mouse wheel events (Firefox)', () => {
    const inputs = notches(10, 30).map(({ time }) => ({
      time,
      deltaY: 3,
      deltaMode: 1,
    }));
    expect(levelsZoomedOut(inputs)).toBeGreaterThanOrEqual(4);
  });

  it('zooms one level for a trackpad swipe with momentum', () => {
    expect(levelsZoomedOut(trackpadSwipe())).toBeCloseTo(1);
  });

  it('treats a trackpad delta of 40 (wheelDeltaY -120) as trackpad', () => {
    const inputs = Array.from({ length: 20 }, (_, i) => {
      const deltaY = i < 10 ? 40 : 40 - (i - 9) * 3;
      return { time: i * 16, deltaY, wheelDeltaY: -3 * deltaY };
    });
    const trackpad = levelsZoomedOut(inputs);
    const mouse = levelsZoomedOut(
      inputs.map((input) => ({ ...input, deltaY: 100, wheelDeltaY: -120 })),
    );
    expect(trackpad).toBeLessThan(mouse);
  });
});
