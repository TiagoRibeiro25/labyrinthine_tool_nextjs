import { and, eq, or } from "drizzle-orm";
import { db } from "../db";
import { userBlocks } from "../db/schema";
import type { DbExecutor } from "./db-transaction";

export async function hasBlockedUser(
	blockerUserId: string,
	blockedUserId: string,
	executor: DbExecutor = db
): Promise<boolean> {
	if (blockerUserId === blockedUserId) {
		return false;
	}

	const rows = await executor
		.select({ id: userBlocks.id })
		.from(userBlocks)
		.where(
			and(
				eq(userBlocks.blockerUserId, blockerUserId),
				eq(userBlocks.blockedUserId, blockedUserId)
			)
		)
		.limit(1);

	return rows.length > 0;
}

export async function isBlockedBetweenUsers(
	aUserId: string,
	bUserId: string,
	executor: DbExecutor = db
): Promise<boolean> {
	if (aUserId === bUserId) {
		return false;
	}

	const rows = await executor
		.select({ id: userBlocks.id })
		.from(userBlocks)
		.where(
			or(
				and(
					eq(userBlocks.blockerUserId, aUserId),
					eq(userBlocks.blockedUserId, bUserId)
				),
				and(
					eq(userBlocks.blockerUserId, bUserId),
					eq(userBlocks.blockedUserId, aUserId)
				)
			)
		)
		.limit(1);

	return rows.length > 0;
}
