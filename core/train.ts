import { step } from "./model.ts";
import { denormalizeParams, fitScale, normalize } from "./scale.ts";
import type { Dataset, Params, TrainOptions, TrainResult } from "./types.ts";

/**
 * Normalize mileage, run `steps` gradient descent updates, then denormalize.
 * Record every intermediate params in `history` — the web view replays it.
 */
export function train(data: Dataset, options: TrainOptions): TrainResult {
  const scale = fitScale(data.mileage);
  const x = normalize(data.mileage, scale);

  let params: Params = options.initial ?? { bias: 0, weight: 0 };
  const history: Params[] = [params];
  for (let i = 0; i < options.steps; i++) {
    params = step(params, x, data.price, options.learningRate);
    history.push(params);
  }

  return { params: denormalizeParams(params, scale), scale, history };
}
