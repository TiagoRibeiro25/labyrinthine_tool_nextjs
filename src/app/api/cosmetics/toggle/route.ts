import { and, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "../../../../db";
import { userCosmetics, users } from "../../../../db/schema";
import { requireSession, parseBody } from "../../../../lib/api-helpers";
import { getCosmeticById } from "../../../../lib/cosmetics";
import { withTransaction } from "../../../../lib/db-transaction";
import { rateLimit, toRateLimitHeaders } from "../../../../lib/rate-limit";
import { getClientIpFromHeaders } from "../../../../lib/request";
import {
	createNotifications,
	getAcceptedFriendIds,
	recordActivityEvent,
} from "../../../../lib/social";
import { cosmeticsToggleBodySchema } from "../../../../lib/validation";

function isUniqueViolation(error: unknown) {
	return (
		typeof error === "object" &&
		error !== null &&
		"code" in error &&
		(error as { code?: string }).code === "23505"
	);
}

function hasUnknownCosmeticId(ids: number[]): boolean {
	return ids.some((id) => !getCosmeticById(id));
}

async function insertIgnoringConflicts(
	executor: typeof db,
	values: Array<{ userId: string; cosmeticId: number }>
) {
	const query = executor.insert(userCosmetics).values(values) as unknown as
		| { onConflictDoNothing?: () => Promise<unknown> }
		| undefined;
	if (query && typeof query.onConflictDoNothing === "function") {
		await query.onConflictDoNothing();
		return;
	}
	await query;
}

export async function POST(req: Request) {
	try {
		const auth = await requireSession();
		if ("error" in auth) return auth.error;

		const userId = auth.userId;
		const clientIp = getClientIpFromHeaders(req.headers);

		const userRateLimit = rateLimit({
			key: `cosmetics:toggle:user:${userId}`,
			limit: 120,
			windowMs: 10 * 60 * 1000,
		});
		if (!userRateLimit.success) {
			return NextResponse.json(
				{ message: "Too many cosmetic updates. Please try again later." },
				{ status: 429, headers: toRateLimitHeaders(userRateLimit) }
			);
		}

		const ipRateLimit = rateLimit({
			key: `cosmetics:toggle:ip:${clientIp}`,
			limit: 300,
			windowMs: 10 * 60 * 1000,
		});
		if (!ipRateLimit.success) {
			return NextResponse.json(
				{ message: "Too many cosmetic updates. Please try again later." },
				{ status: 429, headers: toRateLimitHeaders(ipRateLimit) }
			);
		}

		const actorResult = await db
			.select({ username: users.username })
			.from(users)
			.where(eq(users.id, userId))
			.limit(1);

		const actor = actorResult[0];

		if (!actor) {
			return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
		}

		const parsed = await parseBody(req, cosmeticsToggleBodySchema);
		if ("error" in parsed) return parsed.error;

		if ("unlockIds" in parsed.data) {
			const { unlockIds, lockIds } = parsed.data;
			if (hasUnknownCosmeticId([...unlockIds, ...lockIds])) {
				return NextResponse.json(
					{ message: "One or more cosmetic IDs are invalid." },
					{ status: 400, headers: toRateLimitHeaders(userRateLimit) }
				);
			}

			const outcome = await withTransaction(async (tx) => {
				const existingRecords = unlockIds.length
					? await tx
							.select({ cosmeticId: userCosmetics.cosmeticId })
							.from(userCosmetics)
							.where(
								and(
									eq(userCosmetics.userId, userId),
									inArray(userCosmetics.cosmeticId, unlockIds)
								)
							)
					: [];
				const existingSet = new Set(existingRecords.map((record) => record.cosmeticId));
				const toInsert = unlockIds
					.filter((id) => !existingSet.has(id))
					.map((cosmeticId) => ({ userId, cosmeticId }));

				if (toInsert.length > 0) {
					await insertIgnoringConflicts(tx as unknown as typeof db, toInsert);
					await recordActivityEvent(
						{
							actorUserId: userId,
							eventType: "cosmetic_bulk_unlocked",
							scoreValue: toInsert.length,
							metadata: `${actor.username} unlocked ${toInsert.length} cosmetics.`,
						},
						tx
					);

					const friendIds = await getAcceptedFriendIds(userId, tx);
					await createNotifications(
						friendIds.map((friendId) => ({
							userId: friendId,
							actorUserId: userId,
							type: "friend_bulk_unlock",
							title: `${actor.username} unlocked cosmetics`,
							message: `${toInsert.length} new items were added to their collection.`,
							href: `/profile/${actor.username}`,
						})),
						tx
					);
				}

				if (lockIds.length > 0) {
					await tx
						.delete(userCosmetics)
						.where(
							and(
								eq(userCosmetics.userId, userId),
								inArray(userCosmetics.cosmeticId, lockIds)
							)
						);
				}

				return { unlocked: toInsert.length, locked: lockIds.length };
			});

			return NextResponse.json(
				{
					message: "Cosmetics updated.",
					unlocked: outcome.unlocked,
					locked: outcome.locked,
				},
				{ status: 200, headers: toRateLimitHeaders(userRateLimit) }
			);
		}

		// --- BULK TOGGLE LOGIC ---
		if ("cosmeticIds" in parsed.data) {
			const { cosmeticIds, action } = parsed.data;
			if (hasUnknownCosmeticId(cosmeticIds)) {
				return NextResponse.json(
					{ message: "One or more cosmetic IDs are invalid." },
					{ status: 400, headers: toRateLimitHeaders(userRateLimit) }
				);
			}

			if (action === "unlock") {
				const insertedCount = await withTransaction(async (tx) => {
					const existingRecords = await tx
						.select({ cosmeticId: userCosmetics.cosmeticId })
						.from(userCosmetics)
						.where(
							and(
								eq(userCosmetics.userId, userId),
								inArray(userCosmetics.cosmeticId, cosmeticIds)
							)
						);

					const existingSet = new Set(existingRecords.map((r) => r.cosmeticId));
					const toInsert = cosmeticIds
						.filter((id) => !existingSet.has(id))
						.map((id) => ({ userId, cosmeticId: id }));

					if (toInsert.length > 0) {
						await insertIgnoringConflicts(tx as unknown as typeof db, toInsert);

						await recordActivityEvent(
							{
								actorUserId: userId,
								eventType: "cosmetic_bulk_unlocked",
								scoreValue: toInsert.length,
								metadata: `${actor.username} unlocked ${toInsert.length} cosmetics.`,
							},
							tx
						);

						const friendIds = await getAcceptedFriendIds(userId, tx);
						await createNotifications(
							friendIds.map((friendId) => ({
								userId: friendId,
								actorUserId: userId,
								type: "friend_bulk_unlock",
								title: `${actor.username} unlocked cosmetics`,
								message: `${toInsert.length} new items were added to their collection.`,
								href: `/profile/${actor.username}`,
							})),
							tx
						);
					}

					return toInsert.length;
				});

				return NextResponse.json(
					{ message: "Cosmetics bulk unlocked.", unlocked: insertedCount },
					{ status: 200, headers: toRateLimitHeaders(userRateLimit) }
				);
			}

			if (action === "lock") {
				await withTransaction(async (tx) => {
					await tx
						.delete(userCosmetics)
						.where(
							and(
								eq(userCosmetics.userId, userId),
								inArray(userCosmetics.cosmeticId, cosmeticIds)
							)
						);
				});

				return NextResponse.json(
					{ message: "Cosmetics bulk locked." },
					{ status: 200, headers: toRateLimitHeaders(userRateLimit) }
				);
			}

			return NextResponse.json(
				{ message: "Invalid bulk action." },
				{ status: 400, headers: toRateLimitHeaders(userRateLimit) }
			);
		}

		// --- SINGLE TOGGLE LOGIC ---
		const { cosmeticId } = parsed.data;
		if (!getCosmeticById(cosmeticId)) {
			return NextResponse.json(
				{ message: "Invalid cosmetic ID." },
				{ status: 400, headers: toRateLimitHeaders(userRateLimit) }
			);
		}

		const outcome = await withTransaction(async (tx) => {
			const existing = await tx
				.select({ id: userCosmetics.id })
				.from(userCosmetics)
				.where(
					and(
						eq(userCosmetics.userId, userId),
						eq(userCosmetics.cosmeticId, cosmeticId)
					)
				)
				.limit(1);

			if (existing.length > 0) {
				await tx
					.delete(userCosmetics)
					.where(
						and(
							eq(userCosmetics.userId, userId),
							eq(userCosmetics.cosmeticId, cosmeticId)
						)
					);
				return { unlocked: false };
			}

			await insertIgnoringConflicts(tx as unknown as typeof db, [
				{ userId, cosmeticId },
			]);

			const cosmeticName = getCosmeticById(cosmeticId)?.name;

			await recordActivityEvent(
				{
					actorUserId: userId,
					eventType: "cosmetic_unlocked",
					cosmeticId,
					metadata: cosmeticName
						? `${actor.username} unlocked ${cosmeticName}.`
						: `${actor.username} unlocked a cosmetic.`,
				},
				tx
			);

			const friendIds = await getAcceptedFriendIds(userId, tx);
			await createNotifications(
				friendIds.map((friendId) => ({
					userId: friendId,
					actorUserId: userId,
					type: "friend_unlock",
					title: `${actor.username} found something new`,
					message: cosmeticName
						? `${cosmeticName} was unlocked.`
						: "A new cosmetic was unlocked.",
					href: `/profile/${actor.username}`,
				})),
				tx
			);

			return { unlocked: true };
		});

		return NextResponse.json(
			{
				message: outcome.unlocked ? "Cosmetic unlocked." : "Cosmetic locked.",
				unlocked: outcome.unlocked,
			},
			{ status: 200, headers: toRateLimitHeaders(userRateLimit) }
		);
	} catch (error) {
		if (isUniqueViolation(error)) {
			return NextResponse.json(
				{ message: "One or more cosmetics are already unlocked." },
				{ status: 409 }
			);
		}
		console.error("Error toggling cosmetic:", error);
		return NextResponse.json(
			{ message: "An internal server error occurred." },
			{ status: 500 }
		);
	}
}
