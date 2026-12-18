import { MapLibreLayer } from '@geoblocks/ol-maplibre-layer';
import { atom, getDefaultStore } from 'jotai';
import { atomEffect } from 'jotai-effect';
import LayerGroup from 'ol/layer/Group';
import TileLayer from 'ol/layer/Tile';
import posthog from 'posthog-js';
import {
  getUrlParameter,
  setUrlParameter,
} from '../../../../shared/utils/urlUtils';
import { currentProjectionAtom, mapAtom } from '../../../atoms';
import { ProjectionIdentifier } from '../../../projections/types';
import { preNauticalProjectionAtom } from '../../atoms';
import { BackgroundLayerName, isVectorTileLayer } from '../../backgroundLayers';
import { KvCacheBackgroundLayers } from './kvCache';
import { nauticalBackgroundLayers } from './nautical';
import { nibBackgroundLayers } from './nib';
import { npolarBackgroundLayers } from './npolar';
import { topoCacheBackgroundLayers } from './topoCache';
import { topoVectorBackgroundLayers } from './topoVector';
import { EmptyBackgroundLayer } from './types';
import {
  clearBackgroundLayer,
  fetchCapabilities,
  getVectorTileLayer,
  getWMSLayer,
  getWMTSLayer,
} from './utils';

const emptyBackgroundLayer: EmptyBackgroundLayer = {
  type: 'Empty',
  layerName: 'empty',
};

export const allConfiguredBackgroundLayers = [
  emptyBackgroundLayer,
  ...KvCacheBackgroundLayers,
  ...nibBackgroundLayers,
  ...npolarBackgroundLayers,
  ...nauticalBackgroundLayers,
  ...topoCacheBackgroundLayers,
  ...topoVectorBackgroundLayers,
];

const getDefaultBackgroundLayer = (): BackgroundLayerName => {
  const layerNameFromUrl = getUrlParameter('backgroundLayer');
  const finalLayerName = (layerNameFromUrl ||
    'norgeskart_standard') as BackgroundLayerName;
  return finalLayerName;
};

// Start the initial layer's capabilities fetch when this module loads (~0.5 s before the map asks
// for it, 2026-11-28); getWMTSLayer then awaits the same promise. Not under vitest (no network).
if (import.meta.env.MODE !== 'test') {
  const initial = allConfiguredBackgroundLayers.find(
    (layer) => layer.layerName === getDefaultBackgroundLayer(),
  );
  if (initial?.type === 'WMTS') {
    fetchCapabilities(initial.provider.capabilitiesUrl).catch(() => {});
  }
}

export const backgroundLayerAtom = atom<BackgroundLayerName>(
  getDefaultBackgroundLayer(),
);

export const backgroundLayerAtomEffect = atomEffect((get, set) => {
  const layerName = get(backgroundLayerAtom);

  if (layerName === 'empty') {
    clearBackgroundLayer();
    setUrlParameter('backgroundLayer', 'empty');
    return;
  }
  const layerConfig = allConfiguredBackgroundLayers.find(
    (layer) => layer.layerName === layerName,
  );

  if (!layerConfig) {
    console.warn(`No layer config found for layer name: ${layerName}`);
    return;
  }

  const effect = async () => {
    try {
      const store = getDefaultStore();
      const map = store.get(mapAtom);
      const currentProjection = map.getView().getProjection().getCode();
      const targetProjection =
        layerConfig.requiredProjection ?? currentProjection;

      if (layerConfig.type === 'Empty') {
        clearBackgroundLayer();
        setUrlParameter('backgroundLayer', layerName);
        return;
      }

      let layer: TileLayer | LayerGroup | MapLibreLayer | null = null;
      switch (layerConfig.type) {
        case 'WMTS':
          layer = await getWMTSLayer(layerConfig, targetProjection);
          break;
        case 'VectorTile':
          layer = await getVectorTileLayer(layerConfig);
          break;
        case 'WMS':
          layer = getWMSLayer(layerConfig);
          break;
      }

      if (!layer) {
        if (posthog.__loaded) {
          posthog.captureException(
            new Error('Background layer was not created'),
            {
              errorType: 'background_layer_load_error',
              layerName,
            },
          );
        }
      } else {
        const preNauticalProjection = store.get(preNauticalProjectionAtom);
        clearBackgroundLayer();
        map.addLayer(layer);
        setUrlParameter('backgroundLayer', layerName);
        if (
          layerConfig.requiredProjection &&
          layerConfig.requiredProjection !== currentProjection
        ) {
          set(currentProjectionAtom, layerConfig.requiredProjection);
          if (isVectorTileLayer(layerConfig.layerName)) {
            store.set(
              preNauticalProjectionAtom,
              currentProjection as ProjectionIdentifier,
            );
          }
        } else if (
          preNauticalProjection &&
          !isVectorTileLayer(layerConfig.layerName)
        ) {
          set(currentProjectionAtom, preNauticalProjection);
          store.set(preNauticalProjectionAtom, null);
        }

        if (layerConfig.moveToExtent) {
          map.getView().fit(layerConfig.moveToExtent, { duration: 200 });
        }
      }
    } catch (error) {
      console.error(
        `Error fetching capabilities for layer ${layerName}:`,
        error,
      );
      if (posthog.__loaded) {
        posthog.captureException(error, {
          errorType: 'background_layer_load_error',
          layerName,
        });
      }
    }
  };

  effect();
});
