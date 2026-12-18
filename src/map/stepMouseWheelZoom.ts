import { MapBrowserEvent } from 'ol';
import { zoomByDelta } from 'ol/interaction/Interaction';
import MouseWheelZoom from 'ol/interaction/MouseWheelZoom';
import type { Pixel } from 'ol/pixel';

// A pause longer than this ends a scroll gesture. macOS momentum events arrive
// every frame, so the inertia tail stays part of the gesture that caused it.
const GESTURE_GAP_MS = 100;
const MIN_STEP_DELTA = 4;
const STEP_DURATION_MS = 150;
const MOUSE_STEP_INTERVAL_MS = 80;

const isMouseWheel = (wheelEvent: WheelEvent) => {
  if (wheelEvent.deltaMode === WheelEvent.DOM_DELTA_LINE) return true;
  const { wheelDeltaY = 0 } = wheelEvent as WheelEvent & {
    wheelDeltaY?: number;
  };
  return (
    wheelDeltaY !== 0 &&
    wheelDeltaY % 120 === 0 &&
    Math.abs(wheelDeltaY + 3 * wheelEvent.deltaY) > 1
  );
};

// OL zooms two-finger trackpad scroll continuously and snaps to a level once
// the scroll (incl. macOS momentum) stops, so the map appears to zoom and then
// jumps back. Zoom one level per gesture instead, ignoring the momentum tail.
export class StepMouseWheelZoom extends MouseWheelZoom {
  private lastEventTime = 0;
  private lastStepTime = 0;
  private accumulatedDelta = 0;
  private peakDelta = 0;
  private hasStepped = false;
  private lastMouseStepTime = 0;
  private mouseTargetZoom: number | undefined;
  private mouseStepTimeout: ReturnType<typeof setTimeout> | undefined;

  override handleEvent(mapBrowserEvent: MapBrowserEvent) {
    const wheelEvent = mapBrowserEvent.originalEvent as WheelEvent;
    if (mapBrowserEvent.type !== 'wheel' || wheelEvent.ctrlKey) {
      return super.handleEvent(mapBrowserEvent);
    }
    wheelEvent.preventDefault();

    if (isMouseWheel(wheelEvent)) {
      if (wheelEvent.deltaY !== 0) {
        this.handleMouseWheel(
          wheelEvent.deltaY > 0 ? -1 : 1,
          mapBrowserEvent.pixel,
        );
      }
      return false;
    }

    let delta = wheelEvent.deltaY;
    if (wheelEvent.deltaMode === WheelEvent.DOM_DELTA_PAGE) delta *= 300;
    if (delta === 0) return false;

    const now = Date.now();
    if (now - this.lastEventTime > GESTURE_GAP_MS) {
      this.accumulatedDelta = 0;
      this.peakDelta = 0;
      this.hasStepped = false;
    }
    this.lastEventTime = now;
    this.accumulatedDelta += delta;

    // Momentum decays from the gesture's peak; only a delta at least as strong
    // (e.g. a faster swipe) may zoom another level.
    const absDelta = Math.abs(delta);
    const canStepAgain =
      now - this.lastStepTime >= STEP_DURATION_MS && absDelta >= this.peakDelta;
    this.peakDelta = Math.max(this.peakDelta, absDelta);

    if (
      Math.abs(this.accumulatedDelta) >= MIN_STEP_DELTA &&
      (!this.hasStepped || canStepAgain)
    ) {
      const map = mapBrowserEvent.map;
      const view = map.getView();
      if (view.getAnimating()) view.cancelAnimations();
      zoomByDelta(
        view,
        this.accumulatedDelta > 0 ? -1 : 1,
        map.getCoordinateFromPixel(mapBrowserEvent.pixel),
        STEP_DURATION_MS,
      );
      this.hasStepped = true;
      this.lastStepTime = now;
      this.accumulatedDelta = 0;
    }
    return false;
  }

  private handleMouseWheel(direction: 1 | -1, pixel: Pixel) {
    clearTimeout(this.mouseStepTimeout);
    const wait = this.lastMouseStepTime + MOUSE_STEP_INTERVAL_MS - Date.now();
    if (wait <= 0) {
      this.stepMouseZoom(direction, pixel);
    } else {
      this.mouseStepTimeout = setTimeout(
        () => this.stepMouseZoom(direction, pixel),
        wait,
      );
    }
  }

  private stepMouseZoom(direction: 1 | -1, pixel: Pixel) {
    const map = this.getMap();
    const view = map?.getView();
    const currentZoom = view?.getZoom();
    if (!map || !view || currentZoom === undefined) return;

    const now = Date.now();
    // Continue from where the running step is heading. Its current zoom may have
    // barely moved if rendering is slow, and would round back to the same level.
    const isContinuing =
      view.getAnimating() &&
      now - this.lastMouseStepTime < 2 * STEP_DURATION_MS;
    const baseZoom =
      (isContinuing ? this.mouseTargetZoom : undefined) ?? currentZoom;
    this.mouseTargetZoom = view.getConstrainedZoom(baseZoom + direction);
    this.lastMouseStepTime = now;
    if (this.mouseTargetZoom === undefined) return;

    zoomByDelta(
      view,
      this.mouseTargetZoom - currentZoom,
      map.getCoordinateFromPixel(pixel),
      STEP_DURATION_MS,
    );
  }
}
