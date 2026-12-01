"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { withAuditUser } from "@/lib/audit";
import { authorize, PERMISSION_DENIED_ERROR } from "@/lib/guards";
import type { ActionResult } from "@/types/location";
import { modelIdSchema, modelSchema, type ModelInput } from "@/types/model";

const MODELS_PATH = "/settings/models";
const DUPLICATE_ERROR = "Name already used";
const HAS_PREDICTIONS_EDIT_ERROR = "This model has predictions. Create a new model instead.";
const HAS_PREDICTIONS_DELETE_ERROR = "This model has predictions and can't be deleted.";
const ACTIVE_DELETE_ERROR = "The active model can't be deleted. Activate another model first.";
const NOT_FOUND_ERROR = "Model not found";
const GENERIC_ERROR = "Something went wrong. Please try again.";

interface ModelResult {
  id: string;
}

class ModelActionError extends Error {}

type Tx = Prisma.TransactionClient;

function toErrorMessage(error: unknown): string {
  if (error instanceof ModelActionError) return error.message;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return DUPLICATE_ERROR;
    if (error.code === "P2025") return NOT_FOUND_ERROR;
    if (error.code === "P2003") return HAS_PREDICTIONS_DELETE_ERROR;
  }
  console.error(error);
  return GENERIC_ERROR;
}

function parseOrThrow<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new ModelActionError(parsed.error.issues[0]?.message ?? "Invalid input");
  return parsed.data;
}

async function runModelAction(
  action: string,
  fn: (userId: string) => Promise<ModelResult>,
): Promise<ActionResult<ModelResult>> {
  const user = await authorize(action);
  if (!user) return { success: false, error: PERMISSION_DENIED_ERROR };

  try {
    const data = await fn(user.id);
    revalidatePath(MODELS_PATH);
    return { success: true, data };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
}

async function findModelOrThrow(tx: Tx, id: string) {
  const model = await tx.arimaModel.findUnique({
    where: { id },
    select: { isActive: true, _count: { select: { predictions: true } } },
  });
  if (!model) throw new ModelActionError(NOT_FOUND_ERROR);
  return { isActive: model.isActive, hasPredictions: model._count.predictions > 0 };
}

export async function createModel(input: ModelInput): Promise<ActionResult<ModelResult>> {
  return runModelAction("model:Create", async (userId) => {
    const data = parseOrThrow(modelSchema, input);
    return withAuditUser(userId, (tx) => tx.arimaModel.create({ data, select: { id: true } }));
  });
}

export async function updateModel(id: string, input: ModelInput): Promise<ActionResult<ModelResult>> {
  return runModelAction("model:Update", async (userId) => {
    const modelId = parseOrThrow(modelIdSchema, id);
    const data = parseOrThrow(modelSchema, input);
    return withAuditUser(userId, async (tx) => {
      const { hasPredictions } = await findModelOrThrow(tx, modelId);
      if (hasPredictions) throw new ModelActionError(HAS_PREDICTIONS_EDIT_ERROR);
      return tx.arimaModel.update({ where: { id: modelId }, data, select: { id: true } });
    });
  });
}

export async function activateModel(id: string): Promise<ActionResult<ModelResult>> {
  return runModelAction("model:Activate", async (userId) => {
    const modelId = parseOrThrow(modelIdSchema, id);
    return withAuditUser(userId, async (tx) => {
      // Lock every model row so concurrent activations run one after another and
      // the later one sees (and deactivates) the model the earlier one activated.
      await tx.$queryRaw`SELECT id FROM arima_models FOR UPDATE`;
      await findModelOrThrow(tx, modelId);
      await tx.arimaModel.updateMany({
        where: { isActive: true, id: { not: modelId } },
        data: { isActive: false },
      });
      return tx.arimaModel.update({ where: { id: modelId }, data: { isActive: true }, select: { id: true } });
    });
  });
}

export async function deleteModel(id: string): Promise<ActionResult<ModelResult>> {
  return runModelAction("model:Delete", async (userId) => {
    const modelId = parseOrThrow(modelIdSchema, id);
    return withAuditUser(userId, async (tx) => {
      const { isActive, hasPredictions } = await findModelOrThrow(tx, modelId);
      if (hasPredictions) throw new ModelActionError(HAS_PREDICTIONS_DELETE_ERROR);
      if (isActive) throw new ModelActionError(ACTIVE_DELETE_ERROR);
      return tx.arimaModel.delete({ where: { id: modelId }, select: { id: true } });
    });
  });
}
