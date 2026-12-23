import { and, eq, or, sql } from "drizzle-orm";
import { REALTIME_TOPICS } from "../constants/realtime";
import { db } from "../db";
import { activityEvents, friendRequests, notifications, users } from "../db/schema";
import type { DbExecutor } from "./db-transaction";
import { rateLimit } from "./rate-limit";
import { emitRealtimeHint } from "./realtime";

const MAX_NOTIFICATIONS_PER_BATCH = 500;
const NOTIFICATION_FLOOD_LIMIT = 30;
const NOTIFICATION_FLOOD_WINDOW_MS = 10 * 60 * 1000;

export async function getAcceptedFriendIds(
	userId: string,
	executor: DbExecutor = db
): Promise<string[]> {
	const otherUserId = sql`case when ${friendRequests.senderId} = ${userId} then ${friendRequests.receiverId} else ${friendRequests.senderId} end`;

	const rows = await executor
		.select({ senderId: friendRequests.senderId, receiverId: friendRequests.receiverId })
		.from(friendRequests)
		.where(
			and(
				eq(friendRequests.status, "accepted"),
				or(eq(friendRequests.senderId, userId), eq(friendRequests.receiverId, userId)),
				sql`not exists (
					select 1 from "user_blocks" ub
					where (ub."blocker_user_id" = ${userId} and ub."blocked_user_id" = ${otherUserId})
						or (ub."blocked_user_id" = ${userId} and ub."blocker_user_id" = ${otherUserId})
				)`
			)
		);

	return rows.map((row) => (row.senderId === userId ? row.receiverId : row.senderId));
}

interface ActivityEventInput {
	actorUserId: string;
	eventType: string;
	cosmeticId?: number;
	puzzleType?: string;
	scoreValue?: number;
	metadata?: string;
}

export async function recordActivityEvent(
	input: ActivityEventInput,
	executor: DbExecutor = db
) {
	await executor.insert(activityEvents).values({
		actorUserId: input.actorUserId,
		eventType: input.eventType,
		cosmeticId: input.cosmeticId,
		puzzleType: input.puzzleType,
		scoreValue: input.scoreValue,
		metadata: input.metadata,
	});

	emitRealtimeHint({ topic: REALTIME_TOPICS.ACTIVITY });
}

interface NotificationInput {
	userId: string;
	actorUserId?: string | null;
	type: string;
	title: string;
	message: string;
	href?: string | null;
}

export async function createNotifications(
	items: NotificationInput[],
	executor: DbExecutor = db
) {
	if (items.length === 0) {
		return;
	}

	const acceptedItems: NotificationInput[] = [];
	const seen = new Set<string>();

	for (const item of items) {
		if (acceptedItems.length >= MAX_NOTIFICATIONS_PER_BATCH) {
			break;
		}

		const dedupeKey = [
			item.userId,
			item.type,
			item.title,
			item.message,
			item.href ?? "",
		].join("\u0000");
		if (seen.has(dedupeKey)) {
			continue;
		}
		seen.add(dedupeKey);

		// Prevent notification flooding for a recipient/type pair.
		const floodLimit = rateLimit({
			key: `notifications:${item.userId}:${item.type}`,
			limit: NOTIFICATION_FLOOD_LIMIT,
			windowMs: NOTIFICATION_FLOOD_WINDOW_MS,
		});
		if (!floodLimit.success) {
			continue;
		}

		acceptedItems.push(item);
	}

	if (acceptedItems.length === 0) {
		return;
	}

	await executor.insert(notifications).values(
		acceptedItems.map((item) => ({
			userId: item.userId,
			actorUserId: item.actorUserId ?? null,
			type: item.type,
			title: item.title,
			message: item.message,
			href: item.href ?? null,
		}))
	);

	emitRealtimeHint({
		topic: REALTIME_TOPICS.NOTIFICATIONS,
		userIds: Array.from(new Set(acceptedItems.map((item) => item.userId))),
	});
}

export async function getAdministratorUserIds(
	executor: DbExecutor = db
): Promise<string[]> {
	const rows = await executor
		.select({ id: users.id })
		.from(users)
		.where(eq(users.isAdministrator, true));

	return rows.map((row) => row.id);
}
