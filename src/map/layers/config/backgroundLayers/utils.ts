import type MapLibreLayer from '@geoblocks/ol-maplibre-layer/lib/MapLibreLayer';
import { getDefaultStore } from 'jotai';
import { setWorkerUrl } from 'maplibre-gl';
// `?worker&url` (not plain `?url`) routes the file through Vite's worker
// bundling pipeline, which inlines the worker's own `maplibre-gl-shared.mjs`
// import into one self-contained chunk. Plain `?url` would copy the worker
// file verbatim, leaving that sibling import unresolved -> 404 at runtime.
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { WMTSCapabilities } from 'ol/format';
import LayerGroup from 'ol/layer/Group';
import TileLayer from 'ol/layer/Tile';
import TileWMS from 'ol/source/TileWMS';
import WMTS, { optionsFromCapabilities } from 'ol/source/WMTS';
import { getUrlParameter } from '../../../../shared/utils/urlUtils';
import { mapAtom } from '../../../atoms';
import { createMapLibreLayer } from './createMapLibreLayer';
import { nibTileLoadFunction } from './loadFunctions';
import {
  BackgroundLayer,
  VectorTileBackgroundLayer,
  WMSBackgroundLayer,
  WMTSBackgroundLayer,
} from './types';

// MapLibre GL v6 is ESM-only and locates its vector-tile-parsing worker via
// `import.meta.url` at runtime, which bundlers can't rewrite — every
// bundler-based app needs this one-time call before any `maplibregl.Map` is
// constructed (here, transitively, by `MapLibreLayer` below).
// https://maplibre.org/maplibre-gl-js/docs/guides/v5-to-v6-migration-guide/
setWorkerUrl(maplibreWorkerUrl);

// No fade-in: OpenLayers' default 250 ms is added to every tile, even one served in ~20 ms.
const BACKGROUND_SOURCE_OPTIONS = { transition: 0 };
// No preload
const BACKGROUND_LAYER_OPTIONS = { preload: 0 };

// Capabilities per URL, as the promise: layers sharing a service (topo, topo_graa, ...) and calls
// racing at startup (layer effect + projection change) share one fetch instead of one each.
const capabilitiesCache = new Map<string, Promise<string>>();

export const fetchCapabilities = (url: string): Promise<string> => {
  let pending = capabilitiesCache.get(url);
  if (!pending) {
    pending = fetch(url).then((response) => {
      if (!response.ok) {
        throw new Error(`Failed to fetch capabilities: ${response.statusText}`);
      }
      return response.text();
    });
    pending.catch(() => capabilitiesCache.delete(url));
    capabilitiesCache.set(url, pending);
  }
  return pending;
};

export const getWMTSLayer = async (
  layerConfig: WMTSBackgroundLayer,
  projection = 'EPSG:25833',
) => {
  try {
    const capabilitiesText = await fetchCapabilities(
      layerConfig.provider.capabilitiesUrl,
    );
    const parser = new WMTSCapabilities();
    const capabilities = parser.read(capabilitiesText);
    const advertised = (name?: string) =>
      !!name &&
      !!capabilities.Contents?.Layer?.some(
        (l: { Identifier: string }) => l.Identifier === name,
      );
    const override = layerConfig.projectionLayers?.[projection];
    const useOverride = advertised(override?.wmtsLayerName);
    const above = useOverride && override?.mode === 'above';

    // HiDPI: keep the 1x tile grid from capabilities, fetch the 512 px twin with the same
    // tile ids instead. Without it 256 px tiles get upscaled and look blurry on 2x screens.
    // Only if the service advertises the twin, so the frontend can ship before the service.
    // ?tileResolution=1x|2x overrides the devicePixelRatio choice (side-by-side testing).
    const tileResolution = getUrlParameter('tileResolution');
    const wantHidpi =
      tileResolution === '2x' ||
      (tileResolution !== '1x' && window.devicePixelRatio > 1);
    const hidpi = layerConfig.hidpi;

    const makeSource = (wmtsLayerName: string, hidpiLayerName?: string) => {
      const layerOptions = optionsFromCapabilities(capabilities, {
        layer: wmtsLayerName,
        projection,
      });
      if (!layerOptions) {
        throw new Error(`Layer ${wmtsLayerName} not found in capabilities`);
      }
      layerOptions.urls = layerOptions.urls?.map((url) =>
        url.replace(/^http:\/\//i, 'https://'),
      );
      const hidpiMatrixSet = hidpi?.matrixSets[layerOptions.matrixSet];
      const hidpiLayer = capabilities.Contents?.Layer?.find(
        (l: { Identifier: string }) => l.Identifier === hidpiLayerName,
      ) as { TileMatrixSetLink?: { TileMatrixSet: string }[] } | undefined;
      const hidpiOptions =
        hidpi &&
        hidpiLayerName &&
        wantHidpi &&
        hidpiMatrixSet &&
        hidpiLayer?.TileMatrixSetLink?.some(
          (link) => link.TileMatrixSet === hidpiMatrixSet,
        )
          ? {
              layer: hidpiLayerName,
              matrixSet: hidpiMatrixSet,
              tilePixelRatio: 2,
            }
          : {};
      return layerConfig.layerName.startsWith('Nibcache')
        ? new WMTS({
            ...layerOptions,
            ...BACKGROUND_SOURCE_OPTIONS,
            tileLoadFunction: nibTileLoadFunction,
          })
        : new WMTS({
            ...layerOptions,
            ...hidpiOptions,
            ...BACKGROUND_SOURCE_OPTIONS,
          });
    };

    const mainName = layerConfig.wmtsLayerName ?? layerConfig.layerName;
    const wmts =
      useOverride && !above
        ? makeSource(
            override!.wmtsLayerName,
            override!.hidpiWmtsLayerName ?? hidpi?.wmtsLayerName,
          )
        : makeSource(mainName, hidpi?.wmtsLayerName);

    const id = `bg.${layerConfig.layerName}`;
    if (!above) {
      return new TileLayer({
        ...BACKGROUND_LAYER_OPTIONS,
        source: wmts,
        properties: { id },
      });
    }

    // NP cap: main grid up to its top, NP layer above (own ids; resolutions 0.05 % off,
    // resampled invisibly). Seam/top = grid origins: caps grids have no extent; FAR = unbounded.
    const capSource = makeSource(
      override!.wmtsLayerName,
      override!.hidpiWmtsLayerName,
    );
    const seam = wmts.getTileGrid()?.getOrigin(0)[1];
    const capTop = capSource.getTileGrid()?.getOrigin(0)[1];
    if (seam === undefined || capTop === undefined || capTop <= seam) {
      return new TileLayer({
        ...BACKGROUND_LAYER_OPTIONS,
        source: wmts,
        properties: { id },
      });
    }
    const FAR = 1e8;
    return new LayerGroup({
      layers: [
        new TileLayer({
          ...BACKGROUND_LAYER_OPTIONS,
          source: wmts,
          extent: [-FAR, -FAR, FAR, seam],
        }),
        new TileLayer({
          ...BACKGROUND_LAYER_OPTIONS,
          source: capSource,
          extent: [-FAR, seam, FAR, capTop],
        }),
      ],
      properties: { id },
    });
  } catch (error) {
    console.error(
      `Error fetching capabilities for layer ${layerConfig.layerName}:`,
      error,
    );
    return null;
  }
};

export const getVectorTileLayer = async (
  layerConfig: VectorTileBackgroundLayer,
) => {
  // resolveStyle builds the style from a fetch + reconcile against the tile
  // server; without it MapLibre loads styleUrl itself.
  const style = layerConfig.resolveStyle
    ? await layerConfig.resolveStyle()
    : layerConfig.styleUrl;

  const layer = createMapLibreLayer(
    { style },
    `bg.${layerConfig.layerName}`,
    layerConfig.requiredProjection !== 'EPSG:3857',
  );

  // TODO(ol-maplibre-layer): Remove this workaround after upgrading
  // `@geoblocks/ol-maplibre-layer` to a version that correctly exposes source
  // attributions without manually reading `sourceCaches` / `tileManagers`.
  // Upstream package: https://github.com/geoblocks/ol-maplibre-layer
  layer.getSource()?.setAttributions(() => {
    const mlMap = layer.mapLibreMap;
    if (!mlMap?.style) return [];

    type SourceCache = {
      used: boolean;
      getSource: () => { attribution?: string };
    };
    type MlStyleInternal = {
      sourceCaches?: Record<string, SourceCache>;
      tileManagers?: Record<string, SourceCache>;
    };
    const style = mlMap.style as unknown as MlStyleInternal;
    const caches = style.sourceCaches ?? style.tileManagers;
    if (!caches) return [];
    return Object.values(caches).flatMap((cache) => {
      if (!cache.used) return [];
      try {
        const { attribution } = cache.getSource();
        return attribution
          ? attribution
              .replace(/&copy;/g, '©')
              .split(/(<a.*?<\/a>)/)
              .filter(Boolean)
          : [];
      } catch {
        // getSource() can throw when a MapLibre source has not yet loaded its
        // first tile (internal state not ready). Skip such caches silently.
        return [];
      }
    });
  });
  return layer;
};

export const getWMSLayer = (layerConfig: WMSBackgroundLayer) => {
  const store = getDefaultStore();
  const map = store.get(mapAtom);
  const projection = map.getView().getProjection().getCode();
  const layer = new TileLayer({
    ...BACKGROUND_LAYER_OPTIONS,
    source: new TileWMS({
      url: layerConfig.url,
      params: { ...layerConfig.props, SRS: projection },
      ...BACKGROUND_SOURCE_OPTIONS,
    }),
    properties: { id: `bg.${layerConfig.layerName}` },
  });

  return layer;
};

export const getLayerFromConfig = async (
  layerConfig: BackgroundLayer,
  projection?: string,
): Promise<TileLayer | LayerGroup | MapLibreLayer | null> => {
  if (layerConfig.type === 'WMTS') {
    return await getWMTSLayer(layerConfig, projection);
  }
  if (layerConfig.type === 'VectorTile') {
    return await getVectorTileLayer(layerConfig);
  }
  if (layerConfig.type === 'WMS') {
    return getWMSLayer(layerConfig);
  }
  console.warn(`Unsupported layer type for layerconfig: ${layerConfig}`);
  return null;
};

export const clearBackgroundLayer = () => {
  const store = getDefaultStore();
  const map = store.get(mapAtom);
  const allLayers = map.getLayers().getArray();
  allLayers.forEach((layer) => {
    try {
      const layerId = layer.get('id');
      if (!layerId || layerId.startsWith('bg.')) {
        map.removeLayer(layer);
      }
    } catch (error) {
      console.error('Error while clearing background layers:', error);
    }
  });
};
