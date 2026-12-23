import type { Params, Scale } from "./types.ts";

export function fitScale(values: number[]): Scale {
  // Math.min(...values) overflows the call stack on large arrays
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const range = max - min;
  if (!Number.isFinite(range) || range === 0) {
    throw new Error("cannot normalize: need at least two distinct values");
  }
  return { min, range };
}

export function normalize(values: number[], scale: Scale): number[] {
  return values.map((v) => (v - scale.min) / scale.range);
}

/**
 * Params learned on normalized mileage -> params usable on raw mileage.
 *
 *   price = nBias + nWeight * (mileage - min) / range
 *         = (nBias - nWeight * min / range) + (nWeight / range) * mileage
 *           \___________ bias ____________/   \____ weight ___/
 */
export function denormalizeParams(params: Params, scale: Scale): Params {
  return {
    bias: params.bias - params.weight * scale.min / scale.range,
    weight: params.weight / scale.range,
  };
}
