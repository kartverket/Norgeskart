import { Feature } from 'ol';
import { applyStyle } from 'ol-mapbox-style';
import { FeatureLike } from 'ol/Feature';
import { GeoJSON } from 'ol/format';
import { Geometry } from 'ol/geom';
import VectorLayer from 'ol/layer/Vector';
import { tile as tileStrategy } from 'ol/loadingstrategy';
import { transformExtent } from 'ol/proj';
import VectorSource from 'ol/source/Vector';
import { Fill, Stroke, Style, Text } from 'ol/style';
import { createXYZ } from 'ol/tilegrid';
import type {
  ThemeLayerDefinition,
  ThemeLayerStyle,
} from './themeLayerConfigApi';

const createStyleFromConfig = (
  styleConfig: ThemeLayerStyle | undefined,
): ((feature: FeatureLike) => Style) => {
  return (feature: FeatureLike) => {
    const fill = styleConfig?.fill
      ? new Fill({ color: styleConfig.fill.color })
      : new Fill({ color: 'rgba(128, 128, 128, 0.1)' });

    const stroke = styleConfig?.stroke
      ? new Stroke({
          color: styleConfig.stroke.color,
          width: styleConfig.stroke.width,
        })
      : new Stroke({ color: 'rgb(64, 128, 64)', width: 1 });

    let text: Text | undefined;
    if (styleConfig?.text) {
      const propertyValue = feature.get(styleConfig.text.property);
      if (propertyValue) {
        text = new Text({
          text: String(propertyValue),
          scale: styleConfig.text.scale ?? 1.3,
          fill: new Fill({
            color: styleConfig.text.fill?.color ?? '#000000',
          }),
          stroke: new Stroke({
            color: styleConfig.text.stroke?.color ?? '#FFFFFF',
            width: styleConfig.text.stroke?.width ?? 3,
          }),
        });
      }
    }

    return new Style({ fill, stroke, text });
  };
};

interface OgcStyleList {
  default?: string;
  styles: { id: string; links?: { rel: string; href: string }[] }[];
}

// OGC API - Styles: list styles, follow the `stylesheet` link, apply it to the
// layer. Failures keep the static fallback style from the layer config.
const applyOgcStyle = async (
  layer: VectorLayer,
  layerDef: ThemeLayerDefinition,
) => {
  const base = `${layerDef.ogcApiUrl}/collections/${encodeURIComponent(layerDef.ogcCollection ?? '')}`;
  try {
    const listResponse = await fetch(`${base}/styles?f=json`);
    if (!listResponse.ok) throw new Error(`HTTP ${listResponse.status}`);
    const list: OgcStyleList = await listResponse.json();
    const wanted = layerDef.ogcStyleId ?? list.default ?? list.styles[0]?.id;
    const href = list.styles
      .find((s) => s.id === wanted)
      ?.links?.find((l) => l.rel === 'stylesheet')?.href;
    if (!href) throw new Error(`No stylesheet for style "${wanted}"`);
    const styleResponse = await fetch(href);
    if (!styleResponse.ok) throw new Error(`HTTP ${styleResponse.status}`);
    const glStyle = await styleResponse.json();
    const sourceId = Object.keys(glStyle.sources ?? {})[0];
    await applyStyle(layer, glStyle, sourceId);
  } catch (error) {
    console.warn(`OGC style for ${layerDef.id} failed, using fallback`, error);
  }
};

export const createGeoJsonThemeLayer = (
  layerDef: ThemeLayerDefinition,
  mapProjection: string,
): VectorLayer => {
  const sourceEpsg = layerDef.sourceEpsg ?? 'EPSG:4326';

  const format = new GeoJSON({
    dataProjection: sourceEpsg,
    featureProjection: mapProjection,
  });

  const vectorSource = layerDef.bboxLoading
    ? new VectorSource<Feature<Geometry>>({
        format,
        strategy: tileStrategy(createXYZ({ tileSize: 512 })),
        loader: async (extent, _resolution, projection) => {
          const bbox = transformExtent(extent, projection, sourceEpsg).join(
            ',',
          );
          const separator = layerDef.geojsonUrl?.includes('?') ? '&' : '?';
          const response = await fetch(
            `${layerDef.geojsonUrl}${separator}bbox=${bbox}`,
          );
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return format.readFeatures(await response.json(), {
            featureProjection: projection,
          });
        },
      })
    : new VectorSource<Feature<Geometry>>({
        url: layerDef.geojsonUrl,
        format,
      });

  const layer = new VectorLayer({
    source: vectorSource,
    style: createStyleFromConfig(layerDef.style),
    properties: {
      id: `theme.${layerDef.id}`,
    },
  });

  if (layerDef.ogcApiUrl && layerDef.ogcCollection) {
    void applyOgcStyle(layer, layerDef);
  }

  return layer;
};
