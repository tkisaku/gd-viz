import type { Params, Scale } from "./types.ts";

export function fitScale(values: number[]): Scale {
  throw new Error("TODO: fitScale");
}

export function normalize(values: number[], scale: Scale): number[] {
  throw new Error("TODO: normalize");
}

/**
 * Params learned on normalized mileage -> params usable on raw mileage.
 * See the derivation in ft_linear_regression/train.py.
 */
export function denormalizeParams(params: Params, scale: Scale): Params {
  throw new Error("TODO: denormalizeParams");
}
