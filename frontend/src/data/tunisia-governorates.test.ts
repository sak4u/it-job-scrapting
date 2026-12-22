import { describe, expect, it } from 'vitest';
import geoData from './tunisia-governorates.json';

describe('Tunisia map data', () => {
  const features = (geoData as { features: { properties: { name: string }; geometry: { coordinates: number[][][][] } }[] }).features;

  it('contains all 24 governorates', () => {
    expect(features).toHaveLength(24);
    const names = new Set(features.map((feature) => feature.properties.name));
    for (const expected of ['Tunis', 'Ariana', 'Ben Arous', 'La Manouba', 'Sousse', 'Sfax', 'Le Kef', 'Médenine', 'Kébili']) {
      expect(names.has(expected)).toBe(true);
    }
  });

  it('has valid polygon rings with at least four points', () => {
    for (const feature of features) {
      for (const polygon of feature.geometry.coordinates) {
        expect(polygon[0].length).toBeGreaterThanOrEqual(4);
      }
    }
  });
});
