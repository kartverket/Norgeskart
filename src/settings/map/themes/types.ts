import { ThemeLayerName } from '../../../map/layers/themeWMS';

export type Theme = {
  name: string;
  heading: string;
  subThemes: Theme[];
  directLayers: ThemeLayer[];
};

export type SubTheme = Theme;

export type ThemeLayer = {
  name: ThemeLayerName;
  label: string;
  notReady?: boolean;
  // Has a user style (vector data): shows the style button when on.
  styleable?: boolean;
};
