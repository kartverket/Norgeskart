import { atom } from 'jotai';
import { BackgroundLayerName } from './backgroundLayers';
import { backgroundLayerAtom } from './config/backgroundLayers/atoms';

const backgroundBeforeEconomicMapAtom = atom<BackgroundLayerName | null>(null);

export const hideBackgroundForEconomicMapAtom = atom(
  null,
  (get, set) => {
    const currentBackground = get(backgroundLayerAtom);

    if (currentBackground !== 'empty') {
      set(backgroundBeforeEconomicMapAtom, currentBackground);
      set(backgroundLayerAtom, 'empty');
    }
  },
);

export const restoreBackgroundAfterEconomicMapAtom = atom(
  null,
  (get, set) => {
    const previousBackground = get(backgroundBeforeEconomicMapAtom);

    if (get(backgroundLayerAtom) === 'empty' && previousBackground) {
      set(backgroundLayerAtom, previousBackground);
    }

    set(backgroundBeforeEconomicMapAtom, null);
  },
);
