import { BackgroundLayerName } from '../layers/backgroundLayers';
import { allConfiguredBackgroundLayers } from '../layers/config/backgroundLayers/atoms';
import { ProjectionIdentifier } from '../projections/types';

const backgroundLayerOrder = new Map<BackgroundLayerName, number>([
  ['norgeskart_standard', 1],
  ['norgeskart_gray', 2],
  ['norgeskart_forenklet', 3],
  ['norgeskart_forenklet_gray', 4],
  ['topo-vector', 5],
  ['toporaster', 6],
  ['sjokartraster', 7],
  ['nautical-background', 8],
  ['oceanicelectronic', 9],
  ['Nibcache_web_mercator_v2', 10],
  ['Nibcache_UTM32_EUREF89_v2', 11],
  ['Nibcache_UTM33_EUREF89_v2', 12],
  ['Nibcache_UTM35_EUREF89_v2', 13],
]);

// Not offered in the picker; still configured so old ?backgroundLayer= links keep working.
const hiddenBackgroundLayers: ReadonlySet<BackgroundLayerName> = new Set([
  'empty',
  'Basisdata_NP_Basiskart_Svalbard_WMTS_25833',
  'Basisdata_NP_Basiskart_JanMayen_WMTS_25833',
]);

// Shown with a "Beta" badge in the background layer picker. Standard and Grå are the regular
// backgrounds now (their cache.kartverket.no twins are gone), so no badge.
export const newBackgroundLayers: ReadonlySet<BackgroundLayerName> = new Set([
  'norgeskart_forenklet',
  'norgeskart_forenklet_gray',
]);

const sortBackgroundLayers = (
  a: BackgroundLayerName,
  b: BackgroundLayerName,
) => {
  const priorityA = backgroundLayerOrder.get(a) ?? Number.MAX_SAFE_INTEGER;
  const priorityB = backgroundLayerOrder.get(b) ?? Number.MAX_SAFE_INTEGER;
  if (priorityA !== priorityB) return priorityA - priorityB;
  return a.localeCompare(b);
};

export const getAvailableBackgroundLayers = (
  currentProjection: ProjectionIdentifier,
) =>
  allConfiguredBackgroundLayers
    .filter(
      (layer) =>
        !hiddenBackgroundLayers.has(layer.layerName) &&
        (layer.showForProjections == null ||
          layer.showForProjections.includes(currentProjection)),
    )
    .map((layer) => layer.layerName)
    .sort(sortBackgroundLayers);
