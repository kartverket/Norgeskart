import { getEnv } from '../../../../env';
import { BackgroundLayer, LayerProvider } from './types';

const env = getEnv();

const KvCacheProvider: LayerProvider = {
  capabilitiesUrl:
    env.layerProviderParameters.kartverketCache.baseUrl +
    '/v1/service?Request=GetCapabilities&Service=WMTS',
};

// Old cache.kartverket.no raster. Its Standard ('topo') and gråtone ('topograatone') are gone:
// links to them open norgeskart_standard / norgeskart_gray (backgroundLayers.ts legacyIdMap).
export const KvCacheBackgroundLayers: BackgroundLayer[] = [
  { type: 'WMTS', layerName: 'toporaster', provider: KvCacheProvider },
];
