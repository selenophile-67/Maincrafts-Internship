import datasetJson from './housingDatasetData.json';
import type {
  ColumnKey,
  FeatureInputs,
  FeatureKey,
  HousingDatasetData,
} from '../types/housing';

export const HOUSING_DATA = datasetJson as HousingDatasetData;

export interface FeatureMeta {
  key: FeatureKey;
  label: string;
  unit: string;
  description: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  format: (v: number) => string;
}

export const FEATURE_META: FeatureMeta[] = [
  {
    key: 'MedInc',
    label: 'Median Income',
    unit: '$10k USD',
    description: 'Median household income in block group (tens of thousands of dollars)',
    min: 0.5,
    max: 15.0,
    step: 0.1,
    defaultValue: 3.53,
    format: (v) => `${v.toFixed(2)} ($${Math.round(v * 10)}k)`,
  },
  {
    key: 'HouseAge',
    label: 'House Age',
    unit: 'years',
    description: 'Median age of houses within a census block group',
    min: 1,
    max: 52,
    step: 1,
    defaultValue: 29,
    format: (v) => `${v.toFixed(0)} yrs`,
  },
  {
    key: 'AveRooms',
    label: 'Average Rooms',
    unit: 'rooms / hh',
    description: 'Average number of total rooms per household',
    min: 1.5,
    max: 12.0,
    step: 0.1,
    defaultValue: 5.2,
    format: (v) => `${v.toFixed(1)} rooms`,
  },
  {
    key: 'AveBedrms',
    label: 'Average Bedrooms',
    unit: 'beds / hh',
    description: 'Average number of bedrooms per household',
    min: 0.5,
    max: 4.0,
    step: 0.05,
    defaultValue: 1.05,
    format: (v) => `${v.toFixed(2)} beds`,
  },
  {
    key: 'Population',
    label: 'Block Population',
    unit: 'residents',
    description: 'Total population residing within the block group',
    min: 50,
    max: 6000,
    step: 25,
    defaultValue: 1166,
    format: (v) => `${v.toLocaleString()}`,
  },
  {
    key: 'AveOccup',
    label: 'Average Occupancy',
    unit: 'persons / hh',
    description: 'Average number of household members per dwelling',
    min: 1.0,
    max: 6.5,
    step: 0.1,
    defaultValue: 2.8,
    format: (v) => `${v.toFixed(1)} / hh`,
  },
  {
    key: 'Latitude',
    label: 'Latitude',
    unit: '°N',
    description: 'Geographic latitude (32.5° San Diego to 41.9° Northern CA)',
    min: 32.54,
    max: 41.95,
    step: 0.05,
    defaultValue: 34.26,
    format: (v) => `${v.toFixed(2)}°N`,
  },
  {
    key: 'Longitude',
    label: 'Longitude',
    unit: '°W',
    description: 'Geographic longitude (-124.3° Coast to -114.3° Inland)',
    min: -124.35,
    max: -114.31,
    step: 0.05,
    defaultValue: -118.49,
    format: (v) => `${v.toFixed(2)}°`,
  },
];

export const COLUMN_LABELS: Record<ColumnKey, string> = {
  MedInc: 'MedInc',
  HouseAge: 'HouseAge',
  AveRooms: 'AveRooms',
  AveBedrms: 'AveBedrms',
  Population: 'Population',
  AveOccup: 'AveOccup',
  Latitude: 'Latitude',
  Longitude: 'Longitude',
  MedHouseVal: 'MedHouseVal',
};

export interface NeighborhoodPreset {
  id: string;
  label: string;
  regionNote: string;
  values: FeatureInputs;
}

export const NEIGHBORHOOD_PRESETS: NeighborhoodPreset[] = [
  {
    id: 'median',
    label: 'Dataset Median',
    regionNote: 'Statewide 50th percentile baseline',
    values: {
      MedInc: 3.53,
      HouseAge: 29,
      AveRooms: 5.2,
      AveBedrms: 1.05,
      Population: 1166,
      AveOccup: 2.8,
      Latitude: 34.26,
      Longitude: -118.49,
    },
  },
  {
    id: 'bay_area',
    label: 'Bay Area Coastal',
    regionNote: 'Berkeley / SF Peninsula profile',
    values: {
      MedInc: 7.4,
      HouseAge: 38,
      AveRooms: 6.4,
      AveBedrms: 1.08,
      Population: 980,
      AveOccup: 2.5,
      Latitude: 37.85,
      Longitude: -122.25,
    },
  },
  {
    id: 'los_angeles',
    label: 'Los Angeles Urban',
    regionNote: 'Westside / LA Basin block',
    values: {
      MedInc: 4.8,
      HouseAge: 34,
      AveRooms: 5.0,
      AveBedrms: 1.04,
      Population: 1650,
      AveOccup: 3.1,
      Latitude: 34.05,
      Longitude: -118.25,
    },
  },
  {
    id: 'central_valley',
    label: 'Central Valley',
    regionNote: 'Fresno / Bakersfield inland block',
    values: {
      MedInc: 2.7,
      HouseAge: 18,
      AveRooms: 5.5,
      AveBedrms: 1.09,
      Population: 1450,
      AveOccup: 3.3,
      Latitude: 36.75,
      Longitude: -119.77,
    },
  },
];

export interface PredictionBounds {
  lowUsd: number;
  highUsd: number;
  low100k: number;
  high100k: number;
  halfWidthUsd: number;
}

export function predictHouseValue(inputs: FeatureInputs): {
  rawPred100k: number;
  clampedPred100k: number;
  usd: number;
  isClippedLow: boolean;
  isAboveCap: boolean;
  seMeanUsd: number;
  sePredUsd: number;
  leverageFactor: number;
  ci95: PredictionBounds;
  pi68: PredictionBounds;
  pi95: PredictionBounds;
  maeBand: PredictionBounds;
  contributions: Array<{
    feature: FeatureKey;
    label: string;
    value: number;
    coefficient: number;
    contribution: number;
  }>;
} {
  const { intercept, coefficients, sigmaHat, invXTX, testMetrics } = HOUSING_DATA.model;
  let sum = intercept;
  const xVec: number[] = [1];

  const contributions = FEATURE_META.map((meta) => {
    const val = inputs[meta.key];
    xVec.push(val);
    const coef = coefficients[meta.key];
    const contrib = val * coef;
    sum += contrib;
    return {
      feature: meta.key,
      label: meta.label,
      value: val,
      coefficient: coef,
      contribution: contrib,
    };
  });

  // Compute x_0^T (X^T X)^-1 x_0 for exact OLS standard errors
  let quad = 0;
  for (let a = 0; a < xVec.length; a++) {
    let rowDot = 0;
    const row = invXTX[a];
    for (let b = 0; b < xVec.length; b++) {
      rowDot += row[b] * xVec[b];
    }
    quad += xVec[a] * rowDot;
  }
  const safeQuad = Math.max(0, quad);
  const sigma2 = sigmaHat * sigmaHat;
  const seMean100k = Math.sqrt(sigma2 * safeQuad);
  const sePred100k = Math.sqrt(sigma2 * (1 + safeQuad));

  const z95 = 1.96;
  const clamped = Math.max(0.15, sum);

  const makeBand = (center100k: number, halfWidth100k: number): PredictionBounds => {
    const low100k = Math.max(0.15, center100k - halfWidth100k);
    const high100k = Math.max(low100k, center100k + halfWidth100k);
    return {
      low100k,
      high100k,
      lowUsd: low100k * 100000,
      highUsd: high100k * 100000,
      halfWidthUsd: halfWidth100k * 100000,
    };
  };

  return {
    rawPred100k: sum,
    clampedPred100k: clamped,
    usd: clamped * 100000,
    isClippedLow: sum < 0.15,
    isAboveCap: sum > 5.0,
    seMeanUsd: seMean100k * 100000,
    sePredUsd: sePred100k * 100000,
    leverageFactor: safeQuad * 16512,
    ci95: makeBand(clamped, z95 * seMean100k),
    pi68: makeBand(clamped, sePred100k),
    pi95: makeBand(clamped, z95 * sePred100k),
    maeBand: makeBand(clamped, testMetrics.mae),
    contributions,
  };
}
