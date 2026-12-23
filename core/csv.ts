import type { Dataset } from "./types.ts";

/** Parses `km,price` CSV text with a header line. */
export function parseDataset(text: string): Dataset {
  const mileage: number[] = [];
  const price: number[] = [];
  const lines = text.trim().split(/\r?\n/).slice(1);
  for (const [i, line] of lines.entries()) {
    const [km, p] = line.split(",").map(Number);
    if (!Number.isFinite(km) || !Number.isFinite(p)) {
      throw new Error(`invalid row ${i + 2}: ${JSON.stringify(line)}`);
    }
    mileage.push(km);
    price.push(p);
  }
  if (mileage.length === 0) {
    throw new Error("dataset is empty");
  }
  return { mileage, price };
}
