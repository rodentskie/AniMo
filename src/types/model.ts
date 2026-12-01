import { z } from "zod";

export const MODEL_NAME_MAX_LENGTH = 50;
export const MAX_P = 5;
export const MAX_D = 2;
export const MAX_Q = 5;

// Form values arrive as strings; an empty field must fail instead of coercing to 0.
const order = (label: string, max: number) =>
  z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.coerce
      .number({ error: `${label} is required` })
      .int(`${label} must be a whole number`)
      .min(0, `${label} must be between 0 and ${max}`)
      .max(max, `${label} must be between 0 and ${max}`),
  );

export const modelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(MODEL_NAME_MAX_LENGTH, `Name must be at most ${MODEL_NAME_MAX_LENGTH} characters`),
  p: order("p", MAX_P),
  d: order("d", MAX_D),
  q: order("q", MAX_Q),
});

export const modelIdSchema = z.string().min(1, "Model is required");

export type ModelInput = z.input<typeof modelSchema>;
export type ModelData = z.output<typeof modelSchema>;

export interface ModelOrder {
  p: number;
  d: number;
  q: number;
}

export interface ModelRow extends ModelOrder {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: Date;
  hasPredictions: boolean;
}

export function formatModelOrder({ p, d, q }: ModelOrder): string {
  return `ARIMA(${p}, ${d}, ${q})`;
}
