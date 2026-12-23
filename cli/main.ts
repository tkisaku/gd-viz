import { parseArgs } from "@std/cli/parse-args";
import { TextLineStream } from "@std/streams/text-line-stream";
import {
  estimatePrice,
  type Params,
  parseDataset,
  train,
} from "../core/mod.ts";

const USAGE = `usage: ft_linear_regression <command> [options]

commands:
  train   [--data data.csv] [--out params.json] [--lr 0.1] [--steps 2000]
  predict [mileage] [--params params.json]

Without a mileage argument, predict asks for one.`;

const DEFAULT_PARAMS_PATH = "params.json";

class UsageError extends Error {}

function rejectUnknown(arg: string): boolean {
  if (!arg.startsWith("-")) return true;
  const hint = /^-\d/.test(arg)
    ? ` (use "-- ${arg}" for a negative number)`
    : "";
  throw new UsageError(`unknown option: ${arg}${hint}`);
}

function parseNumberFlag(name: string, value: string): number {
  const n = Number(value);
  if (value.trim() === "" || !Number.isFinite(n)) {
    throw new UsageError(`--${name}: not a number: ${JSON.stringify(value)}`);
  }
  return n;
}

function parseMileage(text: string): number {
  const mileage = Number(text);
  if (text.trim() === "" || Number.isNaN(mileage)) {
    throw new Error(`not a number: ${JSON.stringify(text)}`);
  }
  if (!Number.isFinite(mileage)) {
    throw new Error(`not a finite number: ${JSON.stringify(text)}`);
  }
  if (mileage < 0) {
    throw new Error(`mileage must not be negative: ${JSON.stringify(text)}`);
  }
  return mileage;
}

async function loadParams(path: string): Promise<Params> {
  let text: string;
  try {
    text = await Deno.readTextFile(path);
  } catch (e) {
    // before training, both are 0
    if (e instanceof Deno.errors.NotFound) return { bias: 0, weight: 0 };
    throw e;
  }
  const { bias, weight } = JSON.parse(text);
  if (typeof bias !== "number" || typeof weight !== "number") {
    throw new Error(`${path}: expected numeric "bias" and "weight"`);
  }
  return { bias, weight };
}

async function runTrain(args: string[]): Promise<void> {
  const flags = parseArgs(args, {
    string: ["data", "out", "lr", "steps"],
    default: {
      data: "data.csv",
      out: DEFAULT_PARAMS_PATH,
      lr: "0.1",
      steps: "2000",
    },
    unknown: rejectUnknown,
  });
  const learningRate = parseNumberFlag("lr", flags.lr);
  const steps = parseNumberFlag("steps", flags.steps);
  if (!Number.isInteger(steps) || steps < 0) {
    throw new UsageError(`--steps: must be a non-negative integer`);
  }

  const data = parseDataset(await Deno.readTextFile(flags.data));
  const { params } = train(data, { learningRate, steps });
  await Deno.writeTextFile(flags.out, JSON.stringify(params, null, 2) + "\n");
  console.log(`optimized bias:   ${params.bias}`);
  console.log(`optimized weight: ${params.weight}`);
  console.log(`saved to ${flags.out}`);
}

// prompt() returns null whenever stdin is not a TTY, so read lines ourselves to support pipes too.
async function promptMileage(): Promise<number> {
  const encoder = new TextEncoder();
  const lines = Deno.stdin.readable
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(new TextLineStream());
  const reader = lines.getReader();
  while (true) {
    await Deno.stdout.write(encoder.encode("mileage (km): "));
    const { value, done } = await reader.read();
    if (done) {
      console.log();
      Deno.exit(1);
    }
    try {
      return parseMileage(value.trim());
    } catch (e) {
      console.error(`error: ${(e as Error).message}`);
    }
  }
}

async function runPredict(args: string[]): Promise<void> {
  const flags = parseArgs(args, {
    string: ["params"],
    default: { params: DEFAULT_PARAMS_PATH },
    unknown: rejectUnknown,
  });
  const [arg, ...extra] = flags._.map(String);
  if (extra.length > 0) {
    throw new UsageError(`too many arguments: ${extra.join(" ")}`);
  }
  const mileage = arg === undefined ? await promptMileage() : parseMileage(arg);
  const params = await loadParams(flags.params);
  console.log(estimatePrice(mileage, params));
}

async function main(): Promise<void> {
  const [command, ...rest] = Deno.args;
  switch (command) {
    case "train":
      return await runTrain(rest);
    case "predict":
      return await runPredict(rest);
    case undefined:
    case "-h":
    case "--help":
    case "help":
      console.log(USAGE);
      return;
    default:
      throw new UsageError(`unknown command: ${command}`);
  }
}

try {
  await main();
} catch (e) {
  console.error(`error: ${(e as Error).message}`);
  if (e instanceof UsageError) console.error(`\n${USAGE}`);
  Deno.exit(1);
}
