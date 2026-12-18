import {
  Badge,
  Box,
  CollapsibleContent,
  CollapsibleRoot,
  CollapsibleTrigger,
  Flex,
  Heading,
  Icon,
  Switch,
  Text,
  Tooltip,
} from '@kvib/react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  WARNING_THRESHOLD,
  useThemeLayers,
} from '../../../map/layers/themeLayers';
import { ThemeLayerName } from '../../../map/layers/themeWMS';
import { SubTheme, ThemeLayer } from './types';
import { VectorStyleButton } from './VectorStyleButton';

export const SubThemeSection = ({
  subTheme,
  toggleLayer,
  defaultOpen = false,
}: {
  subTheme: SubTheme;
  toggleLayer: (layerName: ThemeLayerName) => void;
  defaultOpen?: boolean;
}) => {
  const { activeLayerSet, addThemeLayerToMap, removeThemeLayerFromMap } =
    useThemeLayers();

  const { t } = useTranslation();
  const id = useId();
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const getThemeLayers = (theme: SubTheme): ThemeLayer[] => [
    ...theme.directLayers,
    ...theme.subThemes.flatMap(getThemeLayers),
  ];
  const themeLayers = getThemeLayers(subTheme);
  const subthemeLayerNames = themeLayers.map((layer) => layer.name);
  const activeCount = activeLayerSet.size;

  const activeInSubTheme = Array.from(activeLayerSet.values()).filter(
    (layerName) => themeLayers.some((layer) => layer.name === layerName),
  ).length;
  const totalInSubTheme = themeLayers.length;
  const isLayerChecked = (layerName: ThemeLayerName) =>
    activeLayerSet.has(layerName);

  return (
    <Box key={subTheme.name} marginBottom={2}>
      {subTheme.subThemes.length === 0 && subTheme.directLayers.length === 1 ? (
        <LayerLine
          toggleLayer={toggleLayer}
          layer={subTheme.directLayers[0]}
          checked={isLayerChecked(subTheme.directLayers[0].name)}
          disabled={
            !isLayerChecked(subTheme.directLayers[0].name) &&
            activeCount >= WARNING_THRESHOLD
          }
        />
      ) : (
        <CollapsibleRoot
          open={isOpen}
          onOpenChange={(e) => setIsOpen(e.open)}
          m={0}
        >
          <CollapsibleTrigger w={'100%'}>
            <Flex justify={'space-between'} cursor={'pointer'}>
              <Heading fontWeight={'600'} size={{ base: 'xs', md: 'sm' }}>
                {subTheme.heading}
              </Heading>
              <Flex>
                {totalInSubTheme <= 1 ? null : (
                  <Tooltip
                    content={
                      activeInSubTheme === totalInSubTheme
                        ? t(
                            'map.settings.layers.theme.subtheme.toggleall.removeall',
                          )
                        : t(
                            'map.settings.layers.theme.subtheme.toggleall.addall',
                          )
                    }
                    ids={{ trigger: id }}
                  >
                    <Switch
                      colorPalette="green"
                      size="xs"
                      checked={activeInSubTheme === totalInSubTheme}
                      ids={{ root: id }}
                      onCheckedChange={(e) => {
                        if (e.checked) {
                          addThemeLayerToMap(subthemeLayerNames);
                        } else {
                          removeThemeLayerFromMap(subthemeLayerNames);
                        }
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                    />
                  </Tooltip>
                )}
                <Box transform={isOpen ? 'rotate(-90deg)' : 'rotate(90deg)'}>
                  <Icon
                    icon={'chevron_forward'}
                    rotate={'90deg'}
                    transform={'rotate(120deg)'}
                  />
                </Box>
              </Flex>
            </Flex>
          </CollapsibleTrigger>
          <CollapsibleContent>
            {subTheme.subThemes.map((childTheme) => (
              <SubThemeSection
                key={childTheme.name}
                subTheme={childTheme}
                toggleLayer={toggleLayer}
              />
            ))}
            {subTheme.directLayers.map((layer) => (
              <LayerLine
                key={layer.name}
                toggleLayer={toggleLayer}
                layer={layer}
                checked={isLayerChecked(layer.name)}
                disabled={
                  !isLayerChecked(layer.name) &&
                  activeCount >= WARNING_THRESHOLD
                }
              />
            ))}
          </CollapsibleContent>
        </CollapsibleRoot>
      )}
    </Box>
  );
};

export const LayerLine = ({
  toggleLayer,
  layer,
  checked,
  disabled,
}: {
  toggleLayer: (layerName: ThemeLayerName) => void;
  layer: ThemeLayer;
  checked: boolean;
  disabled: boolean;
}) => {
  return (
    <Flex
      key={layer.name}
      justifyContent="space-between"
      paddingTop={2}
      onClick={() => toggleLayer(layer.name)}
      cursor="pointer"
    >
      <Flex alignItems="center" gap={2}>
        <Text fontSize={{ base: 'xs', md: 'sm' }}>{layer.label}</Text>
        {layer.notReady && (
          <Badge colorPalette="orange" size="sm">
            Not Ready
          </Badge>
        )}
      </Flex>
      <Flex alignItems="center" gap={1} marginRight={'24px'}>
        {checked && layer.styleable && (
          <VectorStyleButton layerName={layer.name} />
        )}
        <Switch
          colorPalette="green"
          size="xs"
          checked={checked}
          disabled={disabled}
        />
      </Flex>
    </Flex>
  );
};
