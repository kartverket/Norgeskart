import {
  Alert,
  Box,
  Button,
  createListCollection,
  HStack,
  Radio,
  RadioGroup,
  SelectContent,
  SelectItem,
  SelectItemGroup,
  SelectLabel,
  SelectRoot,
  SelectTrigger,
  SelectValueText,
  Separator,
  Spinner,
  Stack,
  Text,
} from '@kvib/react';
import { usePostHog } from '@posthog/react';
import { useAtomValue, useSetAtom } from 'jotai';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { mapAtom, scaleAtom } from '../../map/atoms';

import { isVectorTileLayer } from '../../map/layers/backgroundLayers';
import { backgroundLayerAtom } from '../../map/layers/config/backgroundLayers/atoms';
import { isPrintDialogOpenAtom } from '../atoms';
import { PrintBox } from './PrintBox';
import {
  getExtentFromMap,
  metersPerMapUnit,
  printBoxLayoutAtom,
} from './atoms';
import { generateMapPdf } from './generateMapPdf';
import { PrintLayout, usePrintCapabilities } from './usePrintCapabilities';

interface ExtentSectionProps {
  onCancel?: () => void;
}

const getFormatOptions = (layouts: PrintLayout[]) => {
  return Array.from(new Set(layouts.map((l) => (l.name.match(/A\d/) || [])[0])))
    .filter(Boolean)
    .map((f) => ({ value: f, label: f }));
};

const getSelectedLayout = (
  layouts: PrintLayout[],
  format: string,
  orientation: string,
) => {
  return layouts.find(
    (l) =>
      l.name.toLowerCase().includes(format.toLowerCase()) &&
      l.name.toLowerCase().includes(orientation),
  );
};

// Fixed print scales (as in Norgeskart3's print menu). 'auto' = box fitted to the screen,
// scale follows the zoom level.
const SCALE_GROUPS = [
  { key: 'detailed', scales: [250, 500, 1000, 2500, 5000] },
  { key: 'topographic', scales: [10000, 25000, 50000, 100000] },
  { key: 'overview', scales: [250000, 500000, 1000000, 2500000] },
];
const AUTO_SCALE = 'auto';
const PT_TO_METERS = 0.0254 / 72; // layout width/height are in pt
// Max share of the map viewport the box may cover after zooming to fit a fixed scale.
const FIT_FRACTION = 0.85;

// Used to scale down the layout size for better fit on screen.
const LAYOUT_SCALE: Record<string, number> = {
  '1_A4_portrait': 0.9,
  '2_A4_landscape': 1.0,
  '3_A3_portrait': 0.8,
  '4_A3_landscape': 0.9,
};

export const ExtentSection = ({ onCancel }: ExtentSectionProps) => {
  const { t } = useTranslation();
  const layouts: PrintLayout[] = usePrintCapabilities();
  const map = useAtomValue(mapAtom);
  const backgroundLayer = useAtomValue(backgroundLayerAtom);
  const setIsPrintDialogOpen = useSetAtom(isPrintDialogOpenAtom);
  const setPrintBoxLayout = useSetAtom(printBoxLayoutAtom);
  const layout = useAtomValue(printBoxLayoutAtom);
  const screenScale = useAtomValue(scaleAtom);
  const ph = usePostHog();

  const [format, setFormat] = useState('A4');
  const [orientation, setOrientation] = useState('portrait');
  const [loading, setLoading] = useState(false);
  // null = auto (scale derived from the screen); else fixed denominator, box follows zoom
  const [fixedScale, setFixedScale] = useState<number | null>(null);
  const [resolution, setResolution] = useState<number | undefined>(
    map?.getView().getResolution(),
  );
  // Ground m per map unit at the centre: 1 in UTM, 1/cosh(y/R) in Web Mercator (lat-dependent).
  const [mpu, setMpu] = useState(1);

  // Live resolution + latitude; view is replaced on projection change.
  useEffect(() => {
    if (!map) return;
    let view = map.getView();
    const update = () => {
      setResolution(view.getResolution());
      setMpu(metersPerMapUnit(map));
    };
    const events = ['change:resolution', 'change:center'] as const;
    const onViewChange = () => {
      events.forEach((e) => view.un(e, update));
      view = map.getView();
      events.forEach((e) => view.on(e, update));
      update();
    };
    events.forEach((e) => view.on(e, update));
    map.on('change:view', onViewChange);
    update();
    return () => {
      events.forEach((e) => view.un(e, update));
      map.un('change:view', onViewChange);
    };
  }, [map]);
  const metersPerPx = resolution ? resolution * mpu : undefined;

  const formatOptions = getFormatOptions(layouts);
  const selectedLayout = getSelectedLayout(layouts, format, orientation);

  const printScale = fixedScale
    ? fixedScale
    : selectedLayout?.width && selectedLayout.width > 0 && metersPerPx
      ? Math.round(
          (layout.widthPx * metersPerPx) /
            (selectedLayout.width * PT_TO_METERS),
        )
      : undefined;

  // Ground size of the page at the fixed scale, in metres.
  const pageW = selectedLayout?.width;
  const pageH = selectedLayout?.height;
  const groundW = fixedScale && pageW ? fixedScale * pageW * PT_TO_METERS : 0;
  const groundH = fixedScale && pageH ? fixedScale * pageH * PT_TO_METERS : 0;

  useEffect(() => {
    if (!selectedLayout) return;

    const layoutScale = LAYOUT_SCALE[selectedLayout.name] || 1;
    const next =
      groundW && groundH && metersPerPx
        ? {
            widthPx: Math.round(groundW / metersPerPx),
            heightPx: Math.round(groundH / metersPerPx),
          }
        : {
            widthPx: Math.round((selectedLayout.width || 0) * layoutScale),
            heightPx: Math.round((selectedLayout.height || 0) * layoutScale),
          };
    setPrintBoxLayout((prev) =>
      prev.widthPx === next.widthPx && prev.heightPx === next.heightPx
        ? prev
        : next,
    );
  }, [selectedLayout, setPrintBoxLayout, groundW, groundH, metersPerPx]);

  // On picking a scale/format: zoom to the closest level where the whole page fits.
  useEffect(() => {
    if (!map || !groundW || !groundH) return;
    const size = map.getSize();
    if (!size) return;
    const view = map.getView();
    const needed =
      Math.max(
        groundW / (size[0] * FIT_FRACTION),
        groundH / (size[1] * FIT_FRACTION),
      ) / metersPerMapUnit(map);
    // direction 1 = round towards zooming out, so the box never overflows
    view.setResolution(view.getConstrainedResolution(needed, 1));
  }, [map, groundW, groundH]);

  const scaleLabel = (s: number) => `1 : ${s.toLocaleString('no-NO')}`;
  const scaleGroups = SCALE_GROUPS.map((g) => ({
    label: t(`printExtent.scaleGroups.${g.key}`),
    items: g.scales.map((s) => ({ value: String(s), label: scaleLabel(s) })),
  }));
  const scaleOptions = [
    { value: AUTO_SCALE, label: t('printExtent.scaleAuto') },
    ...scaleGroups.flatMap((g) => g.items),
  ];

  // "9,8 × 13,4 km" / "71 × 99 m": page footprint on the ground at the fixed scale.
  const groundSize = (() => {
    if (!groundW || !groundH) return null;
    const km = Math.max(groundW, groundH) >= 1000;
    const fmt = (m: number) =>
      (km ? m / 1000 : m).toLocaleString('no-NO', {
        maximumFractionDigits: km && m < 100000 ? 1 : 0,
      });
    return `${fmt(groundW)} × ${fmt(groundH)} ${km ? 'km' : 'm'}`;
  })();

  const handlePrint = async () => {
    const center = map.getView().getCenter();
    const unit = metersPerMapUnit(map);
    const printBoxExtent =
      groundW && groundH && center
        ? [
            center[0] - groundW / unit / 2,
            center[1] - groundH / unit / 2,
            center[0] + groundW / unit / 2,
            center[1] + groundH / unit / 2,
          ]
        : getExtentFromMap(map, layout);
    if (!selectedLayout || !printBoxExtent) return;

    ph.capture('print_extent_initiated', {
      format,
      orientation,
      scale: fixedScale ?? AUTO_SCALE,
    });
    await generateMapPdf({
      map,
      setLoading,
      t,
      layout: selectedLayout,
      backgroundLayer,
      extent: printBoxExtent,
      scale: fixedScale ?? undefined,
      onSuccess: () => {
        ph.capture('print_extent_complete', {
          format,
          orientation,
        });
      },
      onError: (msg) => {
        ph.captureException('print_extent_error', {
          errorType: 'print_extent_error',
          format,
          orientation,
          errorMessage: msg,
        });
      },
    });
  };

  return (
    <Box display="flex" flexDirection="column" minHeight="100%">
      <PrintBox map={map} />
      {isVectorTileLayer(backgroundLayer) && (
        <Alert status="warning" mb={2}>
          {t('printExtent.vectorTileFallbackWarning')}
        </Alert>
      )}
      {map && map.getView().getProjection().getCode() !== 'EPSG:25833' && (
        <Alert status="warning" mb={2}>
          {t('printExtent.projectionWarning')}
        </Alert>
      )}
      <Box
        width="100%"
        border="1px solid"
        borderColor="#E0E0E0"
        borderRadius="8px"
        backgroundColor="white"
        boxShadow="0 2px 4px rgba(0, 0, 0, 0.1)"
        padding={3}
        mb={4}
      >
        <Text fontSize="sm" fontWeight="semibold">
          {t('printExtent.label')}
        </Text>
        <SelectRoot
          collection={createListCollection({ items: formatOptions })}
          value={[format]}
          width="180px"
          onValueChange={(details) => {
            if (details.value.length > 0) {
              setFormat(details.value[0] as 'A4' | 'A3');
            }
          }}
        >
          <HStack gap={4} mt={4}>
            <SelectLabel>{t('printExtent.placeholder')}</SelectLabel>
            <SelectTrigger width="180px">
              <SelectValueText />
            </SelectTrigger>
            <SelectContent>
              {formatOptions.map((format) => (
                <SelectItem key={format.value} item={format.value}>
                  {format.label}
                </SelectItem>
              ))}
            </SelectContent>
          </HStack>
        </SelectRoot>
        <Separator mt={4} />
        <Box mt={4}>
          <Text fontSize="sm" fontWeight="semibold" mb={2}>
            {t('printExtent.orientationHeading')}
          </Text>
          <RadioGroup
            value={orientation}
            onValueChange={(details) => {
              if (details.value !== null) {
                setOrientation(details.value as 'portrait' | 'landscape');
              }
            }}
          >
            <Stack gap={4}>
              <Radio value="portrait">
                {t('printExtent.orientation.portrait')}
              </Radio>
              <Radio value="landscape">
                {t('printExtent.orientation.landscape')}
              </Radio>
            </Stack>
          </RadioGroup>
        </Box>
        <Separator mt={4} />
        <SelectRoot
          mt={4}
          collection={createListCollection({ items: scaleOptions })}
          value={[fixedScale ? String(fixedScale) : AUTO_SCALE]}
          onValueChange={(details) => {
            const v = details.value[0];
            if (!v) return;
            setFixedScale(v === AUTO_SCALE ? null : Number(v));
          }}
        >
          <SelectLabel fontSize="sm" fontWeight="semibold" mb={2}>
            {t('printExtent.scaleSelectLabel')}
          </SelectLabel>
          <SelectTrigger width="100%" maxWidth="280px">
            <SelectValueText />
          </SelectTrigger>
          <SelectContent>
            <SelectItem item={AUTO_SCALE}>
              {t('printExtent.scaleAuto')}
            </SelectItem>
            {scaleGroups.map((group) => (
              <SelectItemGroup key={group.label} label={group.label}>
                {group.items.map((option) => (
                  <SelectItem key={option.value} item={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectItemGroup>
            ))}
          </SelectContent>
        </SelectRoot>
        <Text fontSize="sm" color="gray.600" mt={2} aria-live="polite">
          {fixedScale && groundSize
            ? `${t('printExtent.scaleFixedArea', { size: groundSize })} ${t('printExtent.scaleFixedNote')}`
            : t('printExtent.scaleAutoHelper')}
        </Text>
        {printScale && !fixedScale && (
          <Stack alignItems="flex-start" gap={1}>
            <Separator mt={4} mb={3} width="100%" />
            <Text fontSize="sm" fontWeight="bold">
              {t('printExtent.scale')}: 1 : {printScale.toLocaleString('no-NO')}
            </Text>
            <Text fontSize="sm">
              {t('printExtent.scaleNote', {
                screenScale: screenScale?.toLocaleString('no-NO'),
              })}
            </Text>
          </Stack>
        )}
      </Box>
      <Box
        position="sticky"
        bottom={0}
        zIndex={1}
        width="100%"
        backgroundColor="white"
        marginTop="auto"
        paddingTop={2}
      >
        <Alert status="info" mb={2} alignItems="center">
          {t('printdialog.overlayInstructions')}
        </Alert>
        <HStack width="100%" justifyContent="space-between">
          <Button
            onClick={() => {
              if (onCancel) {
                onCancel();
              } else {
                setIsPrintDialogOpen(false);
              }
            }}
            variant="outline"
          >
            {t('shared.cancel')}
          </Button>
          <HStack>
            {loading && <Spinner />}
            <Button onClick={handlePrint}>
              {t('printdialog.buttons.createMap')}
            </Button>
          </HStack>
        </HStack>
      </Box>
    </Box>
  );
};
