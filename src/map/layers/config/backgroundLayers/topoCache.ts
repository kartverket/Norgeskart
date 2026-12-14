import { getEnv, TopoStyle } from '../../../../env';
import { BackgroundLayer, LayerProvider, WMTSBackgroundLayer } from './types';

const env = getEnv();
const topoCache = env.layerProviderParameters.topoCache;
const layers = topoCache.layers;
const np = layers.np;
const styles = topoCache.styles ?? {};

// One provider (GetCapabilities) per host; layers on the same host share it.
const providers = new Map<string, LayerProvider>();
const providerFor = (baseUrl: string): LayerProvider => {
  let provider = providers.get(baseUrl);
  if (!provider) {
    provider = {
      capabilitiesUrl:
        baseUrl + '/service?SERVICE=WMTS&REQUEST=GetCapabilities',
    };
    providers.set(baseUrl, provider);
  }
  return provider;
};
const TopoCacheProvider = providerFor(topoCache.baseUrl);

// Simple single-layer entry for a styles override (no NP grid or HiDPI twin).
const styleLayer = (layerName: TopoStyle): WMTSBackgroundLayer | undefined => {
  const style = styles[layerName];
  return (
    style && {
      type: 'WMTS',
      layerName,
      wmtsLayerName: style.layer,
      provider: providerFor(style.baseUrl),
    }
  );
};

export const topoCacheBackgroundLayers: BackgroundLayer[] = [
  {
    type: 'WMTS',
    layerName: 'norgeskart_standard',
    wmtsLayerName: layers.standard,
    provider: TopoCacheProvider,
    // NP grid only above norway_25833's top (north of Svalbard); norway_25833 (seeded, = prod)
    // below. The service's NP grid ends at the same line.
    projectionLayers: np && {
      'EPSG:25833': {
        wmtsLayerName: np.standard,
        hidpiWmtsLayerName: np.standard2x,
        mode: 'above',
      },
    },
    hidpi: {
      wmtsLayerName: layers.standard2x,
      // utm32n/utm35n twins: only atgcp1-dev so far; unadvertised ones fall back to 1x.
      matrixSets: {
        norway_25833: 'norway_25833_2x',
        norway_25833_np: 'norway_25833_np_2x',
        utm32n: 'utm32n_2x',
        utm35n: 'utm35n_2x',
      },
    },
    // Legend temporarily hidden until it's ready.
    // legendUrl:
    //   env.layerProviderParameters.topoCache.baseUrl +
    //   '/legend/topo-{scale}.png',
  },
  styleLayer('norgeskart_gray') ?? {
    type: 'WMTS',
    layerName: 'norgeskart_gray',
    wmtsLayerName: layers.gray,
    provider: TopoCacheProvider,
    projectionLayers: np && {
      'EPSG:25833': { wmtsLayerName: np.gray, mode: 'above' },
    },
  },
  ...[
    styleLayer('norgeskart_forenklet'),
    styleLayer('norgeskart_forenklet_gray'),
  ].filter((layer) => layer !== undefined),
];
