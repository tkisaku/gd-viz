/** estimatePrice(mileage) = bias + weight * mileage */
export type Params = {
  bias: number;
  weight: number;
};

/** One row per car: mileage[i] km sold for price[i]. */
export type Dataset = {
  mileage: number[];
  price: number[];
};

/** Min-max scaling: normalized = (value - min) / range */
export type Scale = {
  min: number;
  range: number;
};

/** Partial derivatives of the cost J with respect to each param. */
export type Gradient = {
  bias: number;
  weight: number;
};

export type TrainOptions = {
  learningRate: number;
  steps: number;
  /** Starting point in normalized space. Defaults to { bias: 0, weight: 0 }. */
  initial?: Params;
};

export type TrainResult = {
  /** Denormalized params, ready to use on raw mileage. */
  params: Params;
  /** Scale used to normalize mileage during training. */
  scale: Scale;
  /** Params in normalized space before every step, plus the final one (length = steps + 1). */
  history: Params[];
};
