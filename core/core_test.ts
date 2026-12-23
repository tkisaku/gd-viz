import { assertAlmostEquals, assertEquals } from "@std/assert";
import {
  cost,
  denormalizeParams,
  estimatePrice,
  fitScale,
  gradient,
  normalize,
  parseDataset,
  step,
  train,
} from "./mod.ts";

const data = parseDataset(
  await Deno.readTextFile(new URL("../data/data.csv", import.meta.url)),
);
const scale = { min: 22899, range: 240000 - 22899 };
const x = data.mileage.map((km) => (km - scale.min) / scale.range);
const y = data.price;

// Expected values come from numpy (np.polyfit / direct evaluation).

Deno.test("estimatePrice", () => {
  assertEquals(estimatePrice(1000, { bias: 10, weight: 2 }), 2010);
});

Deno.test("fitScale / normalize", () => {
  assertEquals(fitScale(data.mileage), scale);
  const n = normalize(data.mileage, scale);
  assertEquals(Math.min(...n), 0);
  assertEquals(Math.max(...n), 1);
});

Deno.test("cost", () => {
  assertAlmostEquals(
    cost({ bias: 0, weight: 0 }, x, y),
    20880519.2916667,
    1e-3,
  );
  assertAlmostEquals(
    cost({ bias: 1000, weight: -2000 }, x, y),
    18734844.6296648,
    1e-3,
  );
});

Deno.test("gradient", () => {
  const g = gradient({ bias: 1000, weight: -2000 }, x, y);
  assertAlmostEquals(g.bias, -6051.9336553, 1e-6);
  assertAlmostEquals(g.weight, -2029.1298050, 1e-6);
});

Deno.test("step", () => {
  const p = step({ bias: 1000, weight: -2000 }, x, y, 0.1);
  assertAlmostEquals(p.bias, 1000 + 605.19336553, 1e-6);
  assertAlmostEquals(p.weight, -2000 + 202.91298050, 1e-6);
});

Deno.test("denormalizeParams", () => {
  const p = denormalizeParams({
    bias: 8008.439832646826,
    weight: -4656.591444722161,
  }, scale);
  assertAlmostEquals(p.bias, 8499.599649933218, 1e-6);
  assertAlmostEquals(p.weight, -0.021448963591702307, 1e-12);
});

Deno.test("train converges to least squares", () => {
  const { params, history } = train(data, { learningRate: 0.1, steps: 5000 });
  assertEquals(history.length, 5001);
  assertEquals(history[0], { bias: 0, weight: 0 });
  assertAlmostEquals(params.bias, 8499.5996, 0.5);
  assertAlmostEquals(params.weight, -0.0214490, 1e-5);
});
