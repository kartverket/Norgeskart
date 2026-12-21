import { ThemeLayerConfig } from '../../themeLayerConfigApi';

export const sjoConfig: ThemeLayerConfig = {
  categories: [
    {
      id: 'sjo',
      groupid: 14,
      name: {
        nb: 'Sjø og kyst',
        nn: 'Sjø og kyst',
        en: 'Sea and coast',
      },
    },
    {
      id: 'sjo_dybdedatakvalitet',
      groupid: 14,
      name: {
        nb: 'Dybdedatakvalitet i sjøkart',
        nn: 'Djupnedatakvalitet i sjøkart',
        en: 'Depth data quality in nautical chart',
      },
      wmsUrl: 'https://wms.geonorge.no/skwms1/wms.dybdedatakvalitet_navigasjon',
      parentId: 'sjo',
    },
    {
      id: 'sjo_farlige_bolger',
      groupid: 14,
      name: {
        nb: 'Farlige bølger',
        nn: 'Farlege bølgjer',
        en: 'Dangerous waves',
      },
      wmsUrl: 'https://wms.geonorge.no/skwms1/wms.farlige_bolger',
      infoFormat: 'text/plain',
      parentId: 'sjo',
      featureInfoFields: [
        {
          name: 'omradenavn',
          alias: 'Områdenavn',
        },
        {
          name: 'informasjonnorsk',
          alias: 'Norsk',
        },
        {
          name: 'informasjonengelsk',
          alias: 'English',
        },
        {
          name: 'informasjonnorskfulltekst',
          alias: 'Norsk fulltekst',
        },
      ],
    },
  ],
  layers: [
    {
      id: 'sjoFartsgrenserFritidsfartoy',
      name: {
        nb: 'Fartsgrenser for fritidsfartøy',
        nn: 'Fartsgrenser for fritidsfartøy',
        en: 'Speed limits for recreational vessels',
      },
      layers: 'layer_754',
      categoryId: 'sjo',
      groupid: 14,
      wmsUrl: 'https://services.kystverket.no/wms.ashx',
      queryable: true,
      styles: 'en',
      infoFormat: 'application/vnd.ogc.gml',
      useLegendGraphic: true,
    },
    {
      id: 'sjoVrakOgHefter',
      name: {
        nb: 'Vrak og hefter',
        nn: 'Vrak og hefte',
        en: 'Wrecks and obstructions',
      },
      layers: 'vrak_og_hefter_wms',
      categoryId: 'sjo',
      groupid: 14,
      wmsUrl: 'https://wms.geonorge.no/skwms1/wms.vrak_hefter',
      queryable: true,
      useLegendGraphic: true,
    },
    {
      id: 'sjoAnkerplasser',
      name: {
        nb: 'Ankerplasser',
        nn: 'Ankerplassar',
        en: 'Anchorages',
      },
      layers: 'ankerplasser_wms',
      categoryId: 'sjo',
      groupid: 14,
      wmsUrl: 'https://wms.geonorge.no/skwms1/wms.ankerplasser',
      queryable: true,
      useLegendGraphic: true,
    },
    {
      id: 'sjoFerdselsforbud',
      name: {
        nb: 'Ferdselsforbud',
        nn: 'Ferdselsforbod',
        en: 'Access restrictions',
      },
      layers: 'ferdselsforbud',
      categoryId: 'sjo',
      groupid: 14,
      wmsUrl:
        'https://kart3.miljodirektoratet.no/arcgis/services/vern_restriksjonsomraader/MapServer/WMSServer',
      queryable: true,
      infoFormat: 'application/geo+json',
      useLegendGraphic: true,
    },
    {
      id: 'sjoMilitaereForbudsomraader',
      name: {
        nb: 'Militære forbudsområder',
        nn: 'Militære forbodsområde',
        en: 'Military exclusion zones',
      },
      layers: 'militereforbudsomradesjo',
      categoryId: 'sjo',
      groupid: 14,
      wmsUrl:
        'https://wms.geonorge.no/skwms1/wms.militereforbudsomradersjo',
      queryable: true,
      infoFormat: 'application/vnd.ogc.gml',
      useLegendGraphic: true,
    },

    // --- Dybdedatakvalitet layers ---
    {
      id: 'sjoDybdedatakvalitetSjokart',
      name: {
        nb: 'Dybdedatakvalitet i sjøkart',
        nn: 'Djupnedatakvalitet i sjøkart',
        en: 'Depth data quality in nautical chart',
      },
      layers: 'Dybdedatakvalitet_sjokart',
      categoryId: 'sjo_dybdedatakvalitet',
      groupid: 14,
      queryable: false,
      useLegendGraphic: true,
    },
    {
      id: 'sjoIkkeSjomalt',
      name: {
        nb: 'Ikke sjømålt',
        nn: 'Ikkje sjømålt',
        en: 'Not surveyed',
      },
      layers: 'IkkeSjomalt',
      categoryId: 'sjo_dybdedatakvalitet',
      groupid: 14,
      queryable: false,
      useLegendGraphic: true,
    },

    // --- Farlige bølger layers ---
    {
      id: 'sjoFarligeBolger',
      name: {
        nb: 'Farlige bølger',
        nn: 'Farlege bølgjer',
        en: 'Dangerous waves',
      },
      layers: 'Farlige_bolger',
      categoryId: 'sjo_farlige_bolger',
      groupid: 14,
      queryable: true,
      useLegendGraphic: true,
      singleImage: true,
    },
  ],
};
