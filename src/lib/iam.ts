import "server-only";
import type { Statement } from "@/types/iam";

export type { Statement } from "@/types/iam";

const ARN_PREFIX = "animo";

// Resource `app`: application-wide settings (Settings → Appearance). Admin-only, through `*`.
export const APP_MANAGE_SETTINGS = "app:ManageSettings";

// Resource `contact`: messages from the Contact Us page. Reading and deleting are Admin-only, through `*`.
export const CONTACT_SUBMIT = "contact:Submit";
export const CONTACT_READ = "contact:Read";
export const CONTACT_DELETE = "contact:Delete";

// Resource `chat`: the AniMo Assistant.
export const CHAT_USE = "chat:Use";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function matches(pattern: string, value: string): boolean {
  const source = pattern.split("*").map(escapeRegex).join(".*");
  return new RegExp(`^${source}$`).test(value);
}

function statementMatches(statement: Statement, action: string, resource: string): boolean {
  return (
    statement.actions.some((pattern) => matches(pattern, action)) &&
    statement.resources.some((pattern) => matches(pattern, resource))
  );
}

export function isAllowed(statements: Statement[], action: string, resource: string): boolean {
  const matching = statements.filter((statement) => statementMatches(statement, action, resource));
  if (matching.some((statement) => statement.effect === "DENY")) return false;
  return matching.some((statement) => statement.effect === "ALLOW");
}

export function resourceArn(resource: string, id = "*"): string {
  return `${ARN_PREFIX}:${resource}/${id}`;
}

export function defaultResource(action: string): string {
  return resourceArn(action.split(":")[0]);
}
