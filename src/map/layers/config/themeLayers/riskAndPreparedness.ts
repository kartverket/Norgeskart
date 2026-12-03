import { ThemeLayerConfig } from '../../themeLayerConfigApi';

export const riskAndPreparednessConfig: ThemeLayerConfig = {
  categories: [
    {
      id: 'riskAndPreparedness',
      groupid: 40,
      name: {
        nb: 'Fare, risiko og beredskap',
        nn: 'Fare, risiko og beredskap',
        en: 'Hazards, risk and emergency preparedness',
      },
    },
  ],
  layers: [
    {
      id: 'landslideAndDebrisFlowSusceptibility',
      name: {
        nb: 'Aktsomhet for jord- og flomskred',
        nn: 'Aktsemd for jord- og flaumskred',
        en: 'Landslide and debris flow susceptibility',
      },
      layers:
        'Jord_flomskred_aktsomhetsomrader58338,Jord_flomskred_aktsomhetsomrader',
      categoryId: 'riskAndPreparedness',
      groupid: 40,
      wmsUrl:
        'https://kart.nve.no/enterprise/services/JordFlomskredAktsomhet/MapServer/WMSServer',
      queryable: true,
      infoFormat: 'application/geo+json',
      useLegendGraphic: true,
    },
    {
      id: 'quickClayLandslideSusceptibility',
      name: {
        nb: 'Aktsomhet for kvikkleireskred',
        nn: 'Aktsemd for kvikkleireskred',
        en: 'Quick clay landslide susceptibility',
      },
      layers: 'KvikkleireskredAktsomhetDekning,KvikkleireskredAktsomhet',
      categoryId: 'riskAndPreparedness',
      groupid: 40,
      wmsUrl:
        'https://kart.nve.no/enterprise/services/KvikkleireskredAktsomhet/MapServer/WMSServer',
      queryable: true,
      infoFormat: 'application/geo+json',
      useLegendGraphic: true,
    },
    {
      id: 'snowAvalancheSusceptibility',
      name: {
        nb: 'Aktsomhet for snøskred',
        nn: 'Aktsemd for snøskred',
        en: 'Snow avalanche susceptibility',
      },
      layers:
        'Dekningskart,Skog_med_betydning_for_snoskredfare,S2_snoskred_m_skogeffekt_Aktsomhetsomrade,S2_snoskred_u_skogeffekt_Aktsomhetsomrade,S3_snoskred_Aktsomhetsomrade,PotensieltSkredfareOmr',
      categoryId: 'riskAndPreparedness',
      groupid: 40,
      wmsUrl:
        'https://kart.nve.no/enterprise/services/SnoskredAktsomhet/MapServer/WMSServer',
      queryable: true,
      infoFormat: 'application/geo+json',
      useLegendGraphic: true,
    },
    {
      id: 'floodSusceptibilityAreas',
      name: {
        nb: 'Flom aktsomhetsområder',
        nn: 'Aktsemdsområde for flaum',
        en: 'Flood susceptibility areas',
      },
      layers:
        'FlomAktsomhet_Dekning,Flom_aktsomhetsomrade,MaksimalVannstandstigning',
      categoryId: 'riskAndPreparedness',
      groupid: 40,
      wmsUrl:
        'https://kart.nve.no/enterprise/services/Flomaktsomhet/MapServer/WMSServer',
      queryable: true,
      infoFormat: 'application/geo+json',
      useLegendGraphic: true,
    },
    {
      id: 'rockfallSusceptibilityAreas',
      name: {
        nb: 'Steinsprang - aktsomhetsområder',
        nn: 'Steinsprang - aktsemdsområde',
        en: 'Rockfall susceptibility areas',
      },
      layers: 'Utlopsomrade,Utlosningsomrade,Steinsprang-AktsomhetOmrader',
      categoryId: 'riskAndPreparedness',
      groupid: 40,
      wmsUrl:
        'https://kart.nve.no/enterprise/services/SkredSteinAktR/MapServer/WMSServer',
      queryable: true,
      infoFormat: 'application/geo+json',
      useLegendGraphic: true,
    },
    {
      id: 'radonSusceptibility',
      name: {
        nb: 'Radonaktsomhet',
        nn: 'Radonaktsemd',
        en: 'Radon susceptibility',
      },
      layers: 'Radon_aktsomhet',
      categoryId: 'riskAndPreparedness',
      groupid: 40,
      wmsUrl: 'https://geo.ngu.no/mapserver/RadonUranAktsomhetWMS',
      queryable: true,
      infoFormat: 'application/vnd.ogc.gml',
      useLegendGraphic: true,
    },
    {
      id: 'uraniumSusceptibility',
      name: {
        nb: 'Uranaktsomhet',
        nn: 'Uranaktsemd',
        en: 'Uranium susceptibility',
      },
      layers:
        'Uran_aktsomhet_ingen_data,Uran_aktsomhet_modellert,Uran_aktsomhet_malt',
      categoryId: 'riskAndPreparedness',
      groupid: 40,
      wmsUrl: 'https://geo.ngu.no/mapserver/RadonUranAktsomhetWMS',
      queryable: true,
      infoFormat: 'application/vnd.ogc.gml',
      useLegendGraphic: true,
    },
  ],
};
