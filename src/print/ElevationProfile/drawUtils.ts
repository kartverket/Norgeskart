import { getDefaultStore } from 'jotai';
import { Feature } from 'ol';
import type MapBrowserEvent from 'ol/MapBrowserEvent';
import { LineString } from 'ol/geom';
import Draw, { DrawEvent } from 'ol/interaction/Draw';
import VectorLayer from 'ol/layer/Vector';
import Overlay from 'ol/Overlay';
import { Vector } from 'ol/source';
import { Stroke, Style } from 'ol/style';
import i18n from '../../i18n';
import { mapAtom } from '../../map/atoms';
import { profileLineAtom } from './atoms';

const ELEVATION_LAYER_ID = 'elevationProfileDrawLayer';
let instructionCleanup: (() => void) | null = null;
let instructionController: {
  setAvailable: (available: boolean) => void;
} | null = null;

export const addFeatureToLayer = (geometry: Feature) => {
  const store = getDefaultStore();
  const map = store.get(mapAtom);
  const drawLayer = map
    .getLayers()
    .getArray()
    .find((layer) => layer.get('id') === ELEVATION_LAYER_ID) as
    VectorLayer | undefined;
  if (drawLayer) {
    drawLayer.getSource()?.addFeature(geometry);
  }
};

export const clearDrawLayer = () => {
  const store = getDefaultStore();
  const map = store.get(mapAtom);
  const drawLayer = map
    .getLayers()
    .getArray()
    .find((layer) => layer.get('id') === ELEVATION_LAYER_ID) as
    VectorLayer | undefined;
  if (drawLayer) {
    drawLayer.getSource()?.clear();
  }
};

export const addDrawInteractionToMap = (onDrawEnd: () => void) => {
  const store = getDefaultStore();
  const map = store.get(mapAtom);
  instructionCleanup?.();

  const drawLayer = new VectorLayer({
    source: new Vector(),
    zIndex: 1000,
    properties: { id: ELEVATION_LAYER_ID },
  });

  map.addLayer(drawLayer);
  const drawInteraction = new Draw({
    source: drawLayer.getSource()!,
    type: 'LineString',
  });

  drawLayer.setStyle(
    new Style({
      stroke: new Stroke({
        color: '#ff0000',
        width: 4,
      }),
    }),
  );

  const instructionElement = document.createElement('div');
  instructionElement.classList.add(
    'ol-tooltip',
    'ol-tooltip-measure',
    'ol-tooltip-cursor',
  );
  instructionElement.style.display = 'none';
  const instructionOverlay = new Overlay({
    element: instructionElement,
    offset: [0, -15],
    positioning: 'bottom-center',
    stopEvent: false,
  });
  map.addOverlay(instructionOverlay);

  const setInstruction = (drawing: boolean) => {
    instructionElement.textContent = i18n.t(
      drawing
        ? 'measure.finishInstruction'
        : 'measure.startInstruction',
    );
  };
  setInstruction(false);
  let instructionAvailable = true;

  const handlePointerMove = (event: MapBrowserEvent) => {
    if (event.dragging || !instructionAvailable) return;
    instructionElement.style.display = '';
    instructionOverlay.setPosition(event.coordinate);
  };
  const handlePointerLeave = () => {
    instructionElement.style.display = 'none';
  };
  const viewport = map.getViewport();
  map.on('pointermove', handlePointerMove);
  viewport?.addEventListener('pointerleave', handlePointerLeave);

  const cleanupInstruction = () => {
    map.un('pointermove', handlePointerMove);
    viewport?.removeEventListener('pointerleave', handlePointerLeave);
    map.removeOverlay(instructionOverlay);
    instructionElement.remove();
    instructionController = null;
    if (instructionCleanup === cleanupInstruction) {
      instructionCleanup = null;
    }
  };
  instructionCleanup = cleanupInstruction;
  instructionController = {
    setAvailable: (available) => {
      instructionAvailable = available;
      if (!available) {
        instructionElement.style.display = 'none';
      }
    },
  };

  drawInteraction.on('drawstart', () => {
    drawLayer.getSource()?.clear();
    instructionAvailable = true;
    setInstruction(true);
  });

  const onNewFeature = (feature: Feature) => {
    const geometry = feature.getGeometry();
    if (!geometry) return;
    if (!(geometry instanceof LineString)) return;
    onDrawEnd();
    store.set(profileLineAtom, geometry);
  };

  drawInteraction.on('drawend', (e: DrawEvent) => {
    instructionController?.setAvailable(false);
    setInstruction(false);
    const feature = e.feature;
    onNewFeature(feature);
  });
  map.addInteraction(drawInteraction);

  drawLayer.getSource()?.on('addfeature', (e) => {
    const feature = e.feature;
    if (!feature) return;
    onNewFeature(feature);
  });
};

export const removeDrawInteractionFromMap = () => {
  const store = getDefaultStore();
  const map = store.get(mapAtom);
  instructionCleanup?.();

  const drawLayer = map
    .getLayers()
    .getArray()
    .find((layer) => layer.get('id') === ELEVATION_LAYER_ID) as
    VectorLayer | undefined;

  if (drawLayer) {
    map.removeLayer(drawLayer);
  }

  const drawInteraction = map
    .getInteractions()
    .getArray()
    .find((interaction) => interaction instanceof Draw) as Draw | undefined;

  if (drawInteraction) {
    map.removeInteraction(drawInteraction);
  }
};

export const disableDrawInteraction = () => {
  const store = getDefaultStore();
  const map = store.get(mapAtom);
  const drawInteraction = map
    .getInteractions()
    .getArray()
    .find((interaction) => interaction instanceof Draw) as Draw | undefined;
  drawInteraction?.setActive(false);
};

export const enableDrawInteraction = () => {
  const store = getDefaultStore();
  const map = store.get(mapAtom);
  const drawInteraction = map
    .getInteractions()
    .getArray()
    .find((interaction) => interaction instanceof Draw) as Draw | undefined;
  drawInteraction?.setActive(true);
  instructionController?.setAvailable(true);
};
