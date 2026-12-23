import { db } from "../db";
import { runWithDeferredRealtimeHints } from "./realtime";

export type DbExecutor = Pick<typeof db, "select" | "insert" | "update" | "delete">;

type TransactionCapableDb = Pick<typeof db, "transaction">;

/**
 * Runs a callback inside a database transaction when the runtime driver exposes
 * `transaction`. Falls back to the base executor for lightweight unit mocks
 * that only implement select/insert/update/delete.
 */
export async function withTransaction<T>(
	callback: (executor: DbExecutor) => Promise<T>
): Promise<T> {
	const maybeTransactionalDb = db as unknown as Partial<TransactionCapableDb>;
	const transaction = maybeTransactionalDb.transaction;

	if (typeof transaction === "function") {
		return await runWithDeferredRealtimeHints(
			async () =>
				(await transaction.call(maybeTransactionalDb, (tx) =>
					callback(tx as unknown as DbExecutor)
				)) as T
		);
	}

	return await runWithDeferredRealtimeHints(() => callback(db as unknown as DbExecutor));
}
