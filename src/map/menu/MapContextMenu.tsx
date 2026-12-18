import { Box, HStack, Icon, Stack, Text, toaster } from '@kvib/react';
import { useAtom, useAtomValue } from 'jotai';
import { useTranslation } from 'react-i18next';
import { mapAtom } from '../atoms';
import { ProjectionIdentifier } from '../projections/types';
import {
  mapContextCoordinateAtom,
  mapContextIsOpenAtom,
  mapContextXPosAtom,
  mapContextYPosAtom,
} from './atoms';

export const MapContextMenu = () => {
  const [isOpen, setIsOpen] = useAtom(mapContextIsOpenAtom);
  const x = useAtomValue(mapContextXPosAtom);
  const y = useAtomValue(mapContextYPosAtom);
  const coordinate = useAtomValue(mapContextCoordinateAtom);
  const map = useAtomValue(mapAtom);
  const { t } = useTranslation();
  const mapProjection = map
    .getView()
    .getProjection()
    .getCode() as ProjectionIdentifier;
  const formattedCoordinates = coordinate
    ? formatCoordinates(coordinate, mapProjection)
    : '';

  const copyCoordinates = () => {
    if (!coordinate) return;

    setIsOpen(false);
    navigator.clipboard
      .writeText(formattedCoordinates)
      .then(() => {
        toaster.create({
          title: t('map.contextmenu.items.coordinates.copied'),
          duration: 1500,
        });
      })
      .catch(() => {
        toaster.create({
          title: t('infoBox.coordinateSection.copy.toast.error'),
          type: 'error',
          duration: 3000,
        });
      });
  };

  return (
    <>
      {isOpen && (
        <Box
          position="absolute"
          top={y}
          left={x}
          onClick={(event) => event.stopPropagation()}
          bg="white"
          boxShadow="md"
          borderRadius="md"
          p={2}
        >
          <Stack width="fit-content" maxWidth="320px" gap={2}>
            <HStack
              bg="gray.50"
              borderRadius="sm"
              width="fit-content"
              px={2}
              py={1}
              cursor="pointer"
              role="button"
              tabIndex={0}
              aria-label={t('map.contextmenu.items.coordinates.label')}
              onClick={() => {
                if (!window.getSelection()?.toString()) {
                  copyCoordinates();
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  copyCoordinates();
                }
              }}
            >
              <Text
                fontSize="xs"
                fontFamily="monospace"
                whiteSpace="nowrap"
                userSelect="text"
                flex="1"
              >
                {formattedCoordinates}
              </Text>
              <Icon icon="content_copy" size={18} color="green.700" />
            </HStack>
          </Stack>
        </Box>
      )}
    </>
  );
};

const formatCoordinates = (
  coordinate: [number, number],
  projection: ProjectionIdentifier,
) => {
  const isGeographic =
    projection === 'EPSG:4230' ||
    projection === 'EPSG:4326' ||
    projection === 'EPSG:4258';
  const decimals = isGeographic ? 7 : 2;

  return isGeographic
    ? `${coordinate[1].toFixed(decimals)} ${coordinate[0].toFixed(decimals)}`
    : `${coordinate[0].toFixed(decimals)}, ${coordinate[1].toFixed(decimals)}`;
};
