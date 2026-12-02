import { afterEach, describe, expect, it } from 'vitest';
import { getInitialSelectedResult } from '../../src/search/atoms';

describe('getInitialSelectedResult', () => {
  afterEach(() => {
    window.history.replaceState({}, '', '/');
  });

  it('uses WGS84 for marker coordinates in degree range', () => {
    window.history.replaceState(
      {},
      '',
      '/?markerLat=69.691751&markerLon=30.460494',
    );

    const result = getInitialSelectedResult();

    expect(result?.type).toBe('Coordinate');
    if (result?.type === 'Coordinate') {
      expect(result.coordinate.projection).toBe('EPSG:4326');
      expect(result.lat).toBe(69.691751);
      expect(result.lon).toBe(30.460494);
    }
  });

  it('uses the map projection for projected marker coordinates', () => {
    window.history.replaceState(
      {},
      '',
      '/?markerLat=7807140.51&markerLon=1093310.70&projection=EPSG:25833',
    );

    const result = getInitialSelectedResult();

    expect(result?.type).toBe('Coordinate');
    if (result?.type === 'Coordinate') {
      expect(result.coordinate.projection).toBe('EPSG:25833');
      expect(result.lat).toBe(7807140.51);
      expect(result.lon).toBe(1093310.7);
    }
  });

  it('uses WGS84 for degree coordinates with a projected map projection', () => {
    window.history.replaceState(
      {},
      '',
      '/?markerLat=69.691751&markerLon=30.460494&projection=EPSG:25833',
    );

    const result = getInitialSelectedResult();

    expect(result?.type).toBe('Coordinate');
    if (result?.type === 'Coordinate') {
      expect(result.coordinate.projection).toBe('EPSG:4326');
    }
  });

  it('respects an explicit geographic marker projection', () => {
    window.history.replaceState(
      {},
      '',
      '/?markerLat=69.691751&markerLon=30.460494&projection=EPSG:4230',
    );

    const result = getInitialSelectedResult();

    expect(result?.type).toBe('Coordinate');
    if (result?.type === 'Coordinate') {
      expect(result.coordinate.projection).toBe('EPSG:4230');
    }
  });
});
