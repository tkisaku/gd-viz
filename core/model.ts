import type { Gradient, Params } from "./types.ts";

// error_i = estimatePrice(x_i) - y_i
// J       = (1 / 2m) * Σ error_i²
// ∂J/∂bias   = (1 / m) * Σ error_i
// ∂J/∂weight = (1 / m) * Σ error_i * x_i

export function estimatePrice(mileage: number, params: Params): number {
  throw new Error("TODO: estimatePrice");
}

/** J = MSE / 2 */
export function cost(params: Params, x: number[], y: number[]): number {
  throw new Error("TODO: cost");
}

export function gradient(params: Params, x: number[], y: number[]): Gradient {
  throw new Error("TODO: gradient");
}

/** One gradient descent update: params - learningRate * gradient */
export function step(
  params: Params,
  x: number[],
  y: number[],
  learningRate: number,
): Params {
  throw new Error("TODO: step");
}
