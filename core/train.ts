import type { Dataset, TrainOptions, TrainResult } from "./types.ts";

/**
 * Normalize mileage, run `steps` gradient descent updates, then denormalize.
 * Record every intermediate params in `history` — the web view replays it.
 */
export function train(data: Dataset, options: TrainOptions): TrainResult {
  throw new Error("TODO: train");
}
