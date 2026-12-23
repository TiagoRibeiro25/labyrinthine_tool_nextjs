import { and, ilike, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "../../../db";
import { users } from "../../../db/schema";
import { buildContainsPattern } from "../../../lib/search";
import { getOptionalSessionUserId } from "../../../lib/session-user";
import { getFirstZodErrorMessage, searchQuerySchema } from "../../../lib/validation";

const PUBLIC_CACHE_HEADERS = {
	"Cache-Control": "public, s-maxage=15, stale-while-revalidate=60",
};

const PRIVATE_NO_STORE_HEADERS = {
	"Cache-Control": "private, no-store",
};

export async function GET(req: Request) {
	try {
		const { searchParams } = new URL(req.url);
		const parsedQuery = searchQuerySchema.safeParse({
			q: searchParams.get("q") ?? "",
		});

		if (!parsedQuery.success) {
			return NextResponse.json(
				{ message: getFirstZodErrorMessage(parsedQuery.error) },
				{ status: 400 }
			);
		}

		const query = parsedQuery.data.q;
		const currentUserId = await getOptionalSessionUserId();

		const searchCondition = ilike(users.username, buildContainsPattern(query));
		const whereCondition = currentUserId
			? and(
					searchCondition,
					sql`not exists (
						select 1 from "user_blocks" ub
						where (ub."blocker_user_id" = ${currentUserId} and ub."blocked_user_id" = ${users.id})
							or (ub."blocked_user_id" = ${currentUserId} and ub."blocker_user_id" = ${users.id})
					)`
				)
			: searchCondition;

		// Search for users whose username contains the query (case-insensitive).
		const results = await db
			.select({
				id: users.id,
				username: users.username,
				profilePictureId: users.profilePictureId,
				steamAvatarUrl: users.steamAvatarUrl,
				useSteamAvatar: users.useSteamAvatar,
				discordAvatarUrl: users.discordAvatarUrl,
				useDiscordAvatar: users.useDiscordAvatar,
			})
			.from(users)
			.where(whereCondition)
			.limit(20);

		return NextResponse.json(results, {
			status: 200,
			headers: currentUserId ? PRIVATE_NO_STORE_HEADERS : PUBLIC_CACHE_HEADERS,
		});
	} catch (error) {
		console.error("Error searching users:", error);
		return NextResponse.json(
			{ message: "An internal server error occurred." },
			{ status: 500 }
		);
	}
}
