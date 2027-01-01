import "server-only";
import { defaultResource, isAllowed, matches, type Statement } from "@/lib/iam";

const DATA_ACTIONS = ["location:Read", "dataset:Read", "model:Read", "evaluation:Read", "prediction:Read", "feedback:Read"];

// The assistant reads the database as one role for every user, so it can't apply a policy that hides some of the data.
// Only users who can read everything it can read get data access. Any DENY on these actions, even for one location, rules it out.
export function canQueryData(statements: Statement[]): boolean {
  const isDenied = statements.some(
    ({ effect, actions }) =>
      effect === "DENY" && actions.some((pattern) => DATA_ACTIONS.some((action) => matches(pattern, action))),
  );
  return !isDenied && DATA_ACTIONS.every((action) => isAllowed(statements, action, defaultResource(action)));
}
