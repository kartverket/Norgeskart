import { getEnv } from '../../../../env';
import { ThemeLayerConfig } from '../../themeLayerConfigApi';

const env = getEnv();

export const outdoorRecreationLayerConfig: ThemeLayerConfig = {
  categories: [
    {
      id: 'outdoorRecreation',
      groupid: 5,
      name: {
        nb: 'Natur- og friluftsliv',
        nn: 'Natur- og friluftsliv',
        en: 'Nature and outdoor recreation',
      },
      wmsUrl: 'https://wms.geonorge.no/skwms1/wms.friluftsruter2',
    },
  ],
  layers: [
    {
      id: 'hikingTrails',
      name: {
        nb: 'Fotruter',
        nn: 'Fotruter',
        en: 'Hiking trails',
      },
      layers: 'Fotrute',
      categoryId: 'outdoorRecreation',
      groupid: 5,
      legacyId: 'norgeskart.1011',
      queryable: true,
      filter: `
        <Filter xmlns="http://www.opengis.net/ogc">
          <PropertyIsEqualTo>
            <PropertyName>merking_d</PropertyName>
            <Literal>Merket</Literal>
          </PropertyIsEqualTo>
        </Filter>`.trim(),
    },
    {
      id: 'hikingTrailsUnmarked',
      name: {
        nb: 'Umerkede fotruter',
        nn: 'Umerkte fotruter',
        en: 'Unmarked hiking trails',
      },
      layers: 'Fotrute',
      categoryId: 'outdoorRecreation',
      groupid: 5,
      queryable: true,
      filter: `
        <Filter xmlns="http://www.opengis.net/ogc">
          <PropertyIsEqualTo>
            <PropertyName>merking_d</PropertyName>
            <Literal>Ikke merket</Literal>
          </PropertyIsEqualTo>
        </Filter>`.trim(),
    },
    {
      id: 'routeInfoPoints',
      name: {
        nb: 'Ruteinfopunkt',
        nn: 'Ruteinfopunkt',
        en: 'Route info points',
      },
      layers: 'Ruteinfopunkt',
      categoryId: 'outdoorRecreation',
      groupid: 5,
      legacyId: 'norgeskart.1012',
      queryable: true,
      useLegendGraphic: true,
    },
    {
      id: 'waterTrails',
      name: {
        nb: 'Andre ruter',
        nn: 'Andre ruter',
        en: 'Other routes',
      },
      layers: 'AnnenRute',
      categoryId: 'outdoorRecreation',
      groupid: 5,
      legacyId: 'norgeskart.1015',
      queryable: true,
    },
    {
      id: 'slopeMap',
      name: {
        nb: 'Bratthetskart',
        nn: 'Brattleikskart',
        en: 'Slope map',
      },
      type: 'xyz',
      xyzUrl:
        'https://gis3.nve.no/arcgis/rest/services/wmts/Bratthet_2024/MapServer/tile/{z}/{y}/{x}',
      categoryId: 'outdoorRecreation',
      groupid: 5,
      queryable: false,
      noLegend: true,
    },
    {
      id: 'slopeAndRunoutAreaMap',
      name: {
        nb: 'Bratthets- og utløpsområdekart',
        nn: 'Brattleiks- og utløpsområdekart',
        en: 'Slope and runout area map',
      },
      type: 'xyz',
      xyzUrl:
        'https://gis3.nve.no/arcgis/rest/services/wmts/Bratthet_med_utlop_2024/MapServer/tile/{z}/{y}/{x}',
      categoryId: 'outdoorRecreation',
      groupid: 5,
      queryable: false,
      noLegend: true,
    },
    {
      id: 'protectedAreas',
      name: {
        nb: 'Naturvernområder',
        nn: 'Naturvernområde',
        en: 'Protected areas',
      },
      layers: 'naturvern_omraade',
      categoryId: 'outdoorRecreation',
      groupid: 5,
      wmsUrl:
        'https://kart3.miljodirektoratet.no/arcgis/services/vern/MapServer/WMSServer',
      queryable: true,
      infoFormat: 'application/geo+json',
      useLegendGraphic: true,
    },
    {
      id: 'stateSecuredOutdoorAreas',
      name: {
        nb: 'Statlig sikra friluftsområder',
        nn: 'Statleg sikra friluftslivsområde',
        en: 'State-secured outdoor recreation areas',
      },
      layers: 'friluftsliv_statlig_sikra',
      categoryId: 'outdoorRecreation',
      groupid: 5,
      wmsUrl:
        'https://kart3.miljodirektoratet.no/arcgis/services/friluftsliv_statlig_sikra/MapServer/WMSServer',
      queryable: true,
      infoFormat: 'application/geo+json',
      useLegendGraphic: true,
    },
    {
      id: 'osloMarkaBorder',
      name: {
        nb: 'Markagrensen',
        nn: 'Markagrensa',
        en: 'Oslo Marka border',
      },
      layers: 'Markagrensen',
      categoryId: 'outdoorRecreation',
      wmsUrl: env.layerProviderParameters.geoNorgeWMS.baseUrl + '.markagrensen',
      groupid: 5,
      legacyId: 'norgeskart.1026',
      queryable: false,
    },
  ],
};
