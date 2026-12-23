import type { Gradient, Params } from "./types.ts";

// error_i = estimatePrice(x_i) - y_i
// J       = (1 / 2m) * Σ error_i²
// ∂J/∂bias   = (1 / m) * Σ error_i
// ∂J/∂weight = (1 / m) * Σ error_i * x_i

export function estimatePrice(mileage: number, params: Params): number {
  return params.bias + params.weight * mileage;
}

/** J = MSE / 2 */
export function cost(params: Params, x: number[], y: number[]): number {
  let totalLoss = 0;
  for (let i = 0; i < x.length; i++) {
    const error = estimatePrice(x[i], params) - y[i];
    totalLoss += error * error;
  }
  return totalLoss / x.length / 2;
}

export function gradient(params: Params, x: number[], y: number[]): Gradient {
  let errorSum = 0;
  let weightedErrorSum = 0;
  for (let i = 0; i < x.length; i++) {
    const error = estimatePrice(x[i], params) - y[i];
    errorSum += error;
    weightedErrorSum += error * x[i];
  }
  return {
    bias: errorSum / x.length,
    weight: weightedErrorSum / x.length,
  };
}

/** One gradient descent update: params - learningRate * gradient */
export function step(
  params: Params,
  x: number[],
  y: number[],
  learningRate: number,
): Params {
  const g = gradient(params, x, y);
  return {
    bias: params.bias - learningRate * g.bias,
    weight: params.weight - learningRate * g.weight,
  };
}
