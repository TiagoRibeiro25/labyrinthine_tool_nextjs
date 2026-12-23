import { and, eq, or, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "../../../db";
import { friendRequests, userBlocks, users } from "../../../db/schema";
import { requireSession, parseBody } from "../../../lib/api-helpers";
import { withTransaction } from "../../../lib/db-transaction";
import { rateLimit, toRateLimitHeaders } from "../../../lib/rate-limit";
import { blockActionSchema } from "../../../lib/validation";

export async function GET() {
	try {
		const auth = await requireSession();
		if ("error" in auth) return auth.error;

		const rows = await db
			.select({
				id: userBlocks.id,
				userId: users.id,
				username: users.username,
				profilePictureId: users.profilePictureId,
				steamAvatarUrl: users.steamAvatarUrl,
				useSteamAvatar: users.useSteamAvatar,
				discordAvatarUrl: users.discordAvatarUrl,
				useDiscordAvatar: users.useDiscordAvatar,
				createdAt: userBlocks.createdAt,
			})
			.from(userBlocks)
			.innerJoin(users, eq(users.id, userBlocks.blockedUserId))
			.where(eq(userBlocks.blockerUserId, auth.userId));

		return NextResponse.json({ data: rows }, { status: 200 });
	} catch (error) {
		console.error("Error fetching blocked users:", error);
		return NextResponse.json(
			{ message: "An internal server error occurred." },
			{ status: 500 }
		);
	}
}

export async function POST(req: Request) {
	try {
		const auth = await requireSession();
		if ("error" in auth) return auth.error;

		const userId = auth.userId;
		const userRateLimit = rateLimit({
			key: `blocks:mutate:${userId}`,
			limit: 60,
			windowMs: 10 * 60 * 1000,
		});
		if (!userRateLimit.success) {
			return NextResponse.json(
				{ message: "Too many block updates. Please try again shortly." },
				{ status: 429, headers: toRateLimitHeaders(userRateLimit) }
			);
		}

		const parsed = await parseBody(req, blockActionSchema);
		if ("error" in parsed) {
			return NextResponse.json(
				{ message: "Invalid block request." },
				{ status: 400, headers: toRateLimitHeaders(userRateLimit) }
			);
		}

		const targetRows = await db
			.select({ id: users.id })
			.from(users)
			.where(sql`lower(${users.username}) = ${parsed.data.username.toLowerCase()}`)
			.limit(1);

		const target = targetRows[0];
		if (!target) {
			return NextResponse.json(
				{ message: "User not found." },
				{ status: 404, headers: toRateLimitHeaders(userRateLimit) }
			);
		}

		if (target.id === userId) {
			return NextResponse.json(
				{ message: "You cannot block yourself." },
				{ status: 400, headers: toRateLimitHeaders(userRateLimit) }
			);
		}

		if (parsed.data.action === "block") {
			await withTransaction(async (tx) => {
				await tx
					.insert(userBlocks)
					.values({ blockerUserId: userId, blockedUserId: target.id })
					.onConflictDoNothing();

				await tx
					.delete(friendRequests)
					.where(
						or(
							and(
								eq(friendRequests.senderId, userId),
								eq(friendRequests.receiverId, target.id)
							),
							and(
								eq(friendRequests.senderId, target.id),
								eq(friendRequests.receiverId, userId)
							)
						)
					);
			});

			return NextResponse.json(
				{ message: "User blocked." },
				{ status: 200, headers: toRateLimitHeaders(userRateLimit) }
			);
		}

		if (parsed.data.action === "unblock") {
			await db
				.delete(userBlocks)
				.where(
					and(
						eq(userBlocks.blockerUserId, userId),
						eq(userBlocks.blockedUserId, target.id)
					)
				);

			return NextResponse.json(
				{ message: "User unblocked." },
				{ status: 200, headers: toRateLimitHeaders(userRateLimit) }
			);
		}

		return NextResponse.json(
			{ message: "Invalid block action." },
			{ status: 400, headers: toRateLimitHeaders(userRateLimit) }
		);
	} catch (error) {
		console.error("Error updating block:", error);
		return NextResponse.json(
			{ message: "An internal server error occurred." },
			{ status: 500 }
		);
	}
}
