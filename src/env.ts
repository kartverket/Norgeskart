type layerProviderParameters = {
  norgeIBilder: {
    baseUrl: string;
    apiKey: string;
  };
  kartverketCache: {
    baseUrl: string;
  };
  geoNorgeWMS: {
    baseUrl: string;
  };
  eccProxy: {
    wmsUrl: string;
  };
  npolar: {
    baseUrl: string;
  };
  // rGIS WMS roots for the Topo farge/graa/forenklet theme layers; empty hides the themes.
  topoRgis: {
    fargeUrl: string;
    graaUrl: string;
    forenkletUrl: string;
  };
  topoCache: {
    baseUrl: string;
    // WMTS layer names differ per MapProxy: kart.api maps the norgeskart_* aliases,
    // the cluster-internal dev stacks only serve the legacy topo* names.
    layers: {
      standard: string;
      standard2x: string;
      gray: string;
      // EPSG:25833 twins on the Norwegian Polar Institute tiling (grid norway_25833_np, origin
      // at the North Pole): norway_25833 stops just north of Svalbard. Unset = not served.
      np?: { standard: string; standard2x: string; gray: string };
    };
    // Per-style host + WMTS layer, overriding baseUrl/layers (TOPO_CACHE mixes prod and dev)
    // Forenklet styles only appear when set here.
    styles?: Partial<Record<TopoStyle, { baseUrl: string; layer: string }>>;
  };
  topoVectorMartin: {
    baseUrl: string;
    styleBaseUrl: string;
  };
};

// Internal hosts: the themes only load on the Kartverket network.
const RGIS_DEV = {
  fargeUrl: 'https://tnt-rgis.atgcp1-dev.kartverket-intern.cloud',
  graaUrl: 'https://tnt-rgis-graa.atgcp1-dev.kartverket-intern.cloud',
  forenkletUrl: 'https://tnt-rgis-forenklet.atgcp1-dev.kartverket-intern.cloud',
};

export type TopoStyle =
  'norgeskart_gray' | 'norgeskart_forenklet' | 'norgeskart_forenklet_gray';

const KART_API_LAYERS = {
  standard: 'norgeskart_standard',
  standard2x: 'norgeskart_standard_2x',
  gray: 'norgeskart_gray',
};

// hosts: atgcp1-prod serves norgeskart_*; atgcp1-dev serves the legacy topo* names and is
// the only one with forenklet_graa.
const ATGCP1_PROD_URL = 'https://kart.atgcp1-prod.kartverket.cloud';
const ATGCP1_DEV_URL = 'https://kart.atgcp1-dev.kartverket.cloud';
const ATGCP1_PROD_LAYERS = {
  ...KART_API_LAYERS,
  np: {
    standard: 'norgeskart_standard_np',
    standard2x: 'norgeskart_standard_np_2x',
    gray: 'norgeskart_gray_np',
  },
};

// All four topo styles: Standard and Grå (with their NP twins) from prod, both Forenklet
// styles from dev. Used by prod, test, previews and localhost.
const TOPO_CACHE: layerProviderParameters['topoCache'] = {
  baseUrl: ATGCP1_PROD_URL,
  layers: ATGCP1_PROD_LAYERS,
  styles: {
    norgeskart_forenklet: {
      baseUrl: ATGCP1_DEV_URL,
      layer: 'topo_forenklet',
    },
    norgeskart_forenklet_gray: {
      baseUrl: ATGCP1_DEV_URL,
      layer: 'topo_forenklet_graa',
    },
  },
};

type EnvName = 'local' | 'dev' | 'test' | 'prod';
type Env = {
  apiUrl: string;
  heightDataApiUrl: string;
  geoNorgeApiBaseUrl: string;
  printApiUrl: string;
  usePostHog: boolean;
  layerProviderParameters: layerProviderParameters;
  envName: EnvName;
};

const LOCAL_ENV: Env = {
  usePostHog: false,
  apiUrl: 'https://testapi.norgeskart.no',
  geoNorgeApiBaseUrl: 'https://ws.geonorge.no',
  layerProviderParameters: {
    norgeIBilder: {
      baseUrl: 'https://tilecache.norgeibilder.no',
      apiKey:
        'XfHYfx1C2WFLyx_YIQ691V208TmiXQBOos-XW4ngvUx5-Ruh-_NJpLQ1YmBUDgnh',
    },
    kartverketCache: {
      baseUrl: 'https://cache.kartverket.no',
    },
    geoNorgeWMS: {
      baseUrl: 'https://wms.geonorge.no/skwms1/wms',
    },
    eccProxy: {
      wmsUrl: 'https://tnt-proxy.atkv3-dev.kartverket-intern.cloud/wms',
    },
    npolar: {
      baseUrl: 'https://geodata.npolar.no',
    },
    topoRgis: RGIS_DEV,
    topoCache: TOPO_CACHE,
    topoVectorMartin: {
      baseUrl: 'https://tnt-martin.atgcp1-dev.kartverket-intern.cloud',
      styleBaseUrl: 'https://tnt-kartclient.atgcp1-dev.kartverket-intern.cloud',
    },
  },
  envName: 'local',
  heightDataApiUrl: 'https://hoydedata.no/arcgis/rest',
  printApiUrl: 'https://testapi.norgeskart.no',
};

const DEV_ENV: Env = {
  usePostHog: true,
  apiUrl: 'https://testapi.norgeskart.no',
  geoNorgeApiBaseUrl: 'https://ws.geonorge.no',
  layerProviderParameters: {
    norgeIBilder: {
      baseUrl: 'https://tilecache.norgeibilder.no',
      apiKey:
        'C-Uchk2o_WKPxs1ySOgbV1fGDYisqK1ARRin1snVFgRypTS1HSw8xAQG_yL8-uBxHQpJpgU9qRqmH8Uo3iKLYA..',
    },
    kartverketCache: {
      baseUrl: 'https://cache.kartverket.no',
    },
    geoNorgeWMS: {
      baseUrl: 'https://wms.geonorge.no/skwms1/wms',
    },
    eccProxy: {
      wmsUrl: 'https://tnt-proxy.atkv3-prod.kartverket.cloud/wms',
    },
    npolar: {
      baseUrl: 'https://geodata.npolar.no',
    },
    topoRgis: RGIS_DEV,
    topoCache: {
      baseUrl: 'https://kart.api.kartverket.no',
      layers: KART_API_LAYERS,
    },
    topoVectorMartin: {
      baseUrl: 'https://tnt-martin.atgcp1-dev.kartverket-intern.cloud',
      styleBaseUrl: 'https://tnt-kartclient.atgcp1-dev.kartverket-intern.cloud',
    },
  },
  envName: 'dev',
  heightDataApiUrl: 'https://hoydedata.no/arcgis/rest',
  printApiUrl: 'https://testapi.norgeskart.no',
};

const PROD_ENV: Env = {
  usePostHog: true,
  apiUrl: 'https://api.norgeskart.no',
  geoNorgeApiBaseUrl: 'https://ws.geonorge.no',
  layerProviderParameters: {
    norgeIBilder: {
      baseUrl: 'https://tilecache.norgeibilder.no',
      apiKey:
        'C-Uchk2o_WKPxs1ySOgbV_QfuZ-oS6b6gUCdXgAYPExQwx_lu0PpbszjZVXx0Lsc',
    },
    kartverketCache: {
      baseUrl: 'https://cache.kartverket.no',
    },
    geoNorgeWMS: {
      baseUrl: 'https://wms.geonorge.no/skwms1/wms',
    },
    eccProxy: {
      wmsUrl: 'https://tnt-proxy.atkv3-prod.kartverket.cloud/wms',
    },
    npolar: {
      baseUrl: 'https://geodata.npolar.no',
    },
    topoRgis: { fargeUrl: '', graaUrl: '', forenkletUrl: '' },
    topoCache: TOPO_CACHE,
    topoVectorMartin: {
      baseUrl: 'https://tnt-martin.atgcp1-dev.kartverket-intern.cloud',
      styleBaseUrl: 'https://tnt-kartclient.atgcp1-dev.kartverket-intern.cloud',
    },
  },
  envName: 'prod',
  heightDataApiUrl: 'https://hoydedata.no/arcgis/rest',
  printApiUrl: 'https://api.norgeskart.no',
};

// test.norgeskart.no: prod settings plus the Topo rGIS theme layers (test-only tester).
const TEST_ENV: Env = {
  ...PROD_ENV,
  layerProviderParameters: {
    ...PROD_ENV.layerProviderParameters,
    topoRgis: RGIS_DEV,
  },
};

// norgeskart-preview-*: dev settings with all four topo styles.
const PREVIEW_ENV: Env = {
  ...DEV_ENV,
  layerProviderParameters: {
    ...DEV_ENV.layerProviderParameters,
    topoCache: TOPO_CACHE,
  },
};

const getEnvName = (): EnvName => {
  return getEnv().envName;
};

const getEnv = (): Env => {
  const domain = document.location.hostname;
  const previewRegex =
    /norgeskart-preview-.+\.atkv3-dev\.kartverket(?:-intern)?\.cloud/m;
  if (domain == 'localhost') {
    return LOCAL_ENV;
  }
  if (
    domain == 'norgeskart.atgcp1-dev.kartverket-intern.cloud' ||
    domain == 'norgeskart5.atkv3-dev.kartverket-intern.cloud'
  ) {
    return DEV_ENV;
  }
  if (previewRegex.test(domain)) {
    return PREVIEW_ENV;
  }
  if (domain == 'test.norgeskart.no') {
    return TEST_ENV;
  }
  if (domain == 'norgeskart.no' || domain == 'www.norgeskart.no') {
    return PROD_ENV;
  }
  console.error(`Unknown domain: ${domain}`);
  return DEV_ENV;
};

export { getEnv, getEnvName };
