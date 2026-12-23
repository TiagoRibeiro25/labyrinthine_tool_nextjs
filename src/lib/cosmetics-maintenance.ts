import { notInArray } from "drizzle-orm";
import { db } from "../db";
import { userCosmetics } from "../db/schema";
import { allCosmetics } from "./cosmetics";
import type { DbExecutor } from "./db-transaction";

/**
 * Removes stored cosmetic unlocks that are no longer present in the current
 * cosmetics catalogue. Runs against the runtime catalogue so catalogue changes
 * are reconciled on the next server start or cleanup run.
 */
export async function pruneInvalidUserCosmetics(
	executor: DbExecutor = db,
	validIds: readonly number[] = allCosmetics.map((cosmetic) => cosmetic.id)
): Promise<void> {
	if (validIds.length === 0) {
		// Refuse to wipe every unlock if the catalogue failed to load.
		return;
	}

	await executor
		.delete(userCosmetics)
		.where(notInArray(userCosmetics.cosmeticId, [...validIds]));
}
