import {
  Box,
  Button,
  Image,
  MenuContent,
  MenuRoot,
  MenuTrigger,
  Text,
} from '@kvib/react';
import { usePostHog } from '@posthog/react';
import { useAtom, useAtomValue } from 'jotai';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { currentProjectionAtom, getBackgroundLayerImageName } from '../atoms';
import type { BackgroundLayerName } from '../layers/backgroundLayers';
import { backgroundLayerAtom } from '../layers/config/backgroundLayers/atoms';
import { BackgroundLayerGrid } from './BackgroundLayerGrid';
import { getAvailableBackgroundLayers } from './utils';

export const BackgroundLayerPopover = () => {
  const [open, setOpen] = useState(false);
  const [backgroundLayer, setBackgroundLayer] = useAtom(backgroundLayerAtom);
  const currentProjection = useAtomValue(currentProjectionAtom);
  const { t } = useTranslation();
  const ph = usePostHog();

  const backgroundLayers = getAvailableBackgroundLayers(currentProjection);
  const flyfotoLayer = backgroundLayers.find((layer) =>
    layer.startsWith('Nibcache_'),
  );
  const preferredLayers: BackgroundLayerName[] = [
    'norgeskart_standard',
    ...(flyfotoLayer ? [flyfotoLayer] : []),
    'toporaster',
    'norgeskart_gray',
    'norgeskart_forenklet',
    'norgeskart_forenklet_gray',
  ];
  const orderedLayers = [
    ...preferredLayers.filter((layer) => backgroundLayers.includes(layer)),
    ...backgroundLayers.filter((layer) => !preferredLayers.includes(layer)),
  ];
  const displayedLayers = [...orderedLayers].reverse();
  return (
    <MenuRoot
      open={open}
      onOpenChange={(e) => {
        setOpen(e.open);
        if (e.open) ph.capture('background_layer_picker_opened');
      }}
      positioning={{ placement: 'top-start', offset: { mainAxis: 2 } }}
    >
      <MenuTrigger asChild>
        <Button
          pointerEvents="auto"
          width="84px"
          height="64px"
          borderRadius="4px"
          overflow="hidden"
          cursor="pointer"
          padding={0}
          aria-label={t('search.backgroundChooser.label')}
          border="3px solid"
          borderColor="white"
          boxShadow="0 2px 10px rgba(0, 0, 0, 0.35)"
        >
          <Image
            src={`/backgroundlayerImages/${getBackgroundLayerImageName(backgroundLayer)}.png`}
            alt={t(
              `map.settings.layers.mapNames.backgroundMaps.${backgroundLayer}`,
            )}
            width="100%"
            height="100%"
            objectFit="cover"
          />
          <Box position="absolute" inset={0} bg="rgba(0, 0, 0, 0.16)" />
          <Box
            position="absolute"
            left={0}
            right={0}
            bottom={0}
            px={1.5}
            py={0.5}
            bg="rgba(0, 0, 0, 0.68)"
          >
            <Text
              color="white"
              fontSize="10px"
              fontWeight="semibold"
              textAlign="center"
              lineHeight="short"
            >
              {t('map.controls.backgroundLayer.label')}
            </Text>
          </Box>
        </Button>
      </MenuTrigger>
      <MenuContent
        portalled={false}
        width="84px"
        minW="0"
        height="fit-content"
        maxH="none"
        overflow="visible"
        maxW="calc(100vw - 2rem)"
        borderRadius="4px"
        boxShadow="lg"
        paddingTop="0"
        paddingBottom="0"
      >
        <BackgroundLayerGrid
          layers={displayedLayers.map((layerName) => ({
            value: layerName,
            label: t(
              `map.settings.layers.mapNames.backgroundMaps.${layerName}`,
            ),
            shortLabel: t(
              `map.settings.layers.mapNames.shortBackgroundMaps.${
                layerName.startsWith('Nibcache_')
                  ? 'Nibcache_web_mercator_v2'
                  : layerName === 'norgeskart_standard'
                    ? 'topo'
                    : layerName === 'norgeskart_gray'
                      ? 'topograatone'
                      : layerName
              }`,
              {
                defaultValue: t(
                  `map.settings.layers.mapNames.backgroundMaps.${layerName}`,
                ),
              },
            ),
          }))}
          currentLayer={backgroundLayer}
          columns={1}
          setLayer={(layerName) => {
            ph.capture('background_layer_changed', {
              layer: layerName,
              source: 'popover',
            });
            setBackgroundLayer(layerName);
            setOpen(false);
          }}
        />
      </MenuContent>
    </MenuRoot>
  );
};
