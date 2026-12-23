import { NextResponse } from "next/server";
import { PUZZLE_CHALLENGE_TTL_MS } from "../../../../constants/puzzles";
import { db } from "../../../../db";
import { puzzleChallenges } from "../../../../db/schema";
import { requireSession, parseBody } from "../../../../lib/api-helpers";
import {
	generateChallengeState,
	serializeChallengeState,
} from "../../../../lib/puzzle-challenges";
import { rateLimit, toRateLimitHeaders } from "../../../../lib/rate-limit";
import { getClientIpFromHeaders } from "../../../../lib/request";
import { puzzleChallengeBodySchema } from "../../../../lib/validation";

export async function POST(req: Request) {
	try {
		const auth = await requireSession();
		if ("error" in auth) return auth.error;

		const userId = auth.userId;
		const clientIp = getClientIpFromHeaders(req.headers);

		const userRateLimit = rateLimit({
			key: `puzzles:challenge:user:${userId}`,
			limit: 120,
			windowMs: 10 * 60 * 1000,
		});
		if (!userRateLimit.success) {
			return NextResponse.json(
				{ message: "Too many puzzle starts. Please try again later." },
				{ status: 429, headers: toRateLimitHeaders(userRateLimit) }
			);
		}

		const ipRateLimit = rateLimit({
			key: `puzzles:challenge:ip:${clientIp}`,
			limit: 300,
			windowMs: 10 * 60 * 1000,
		});
		if (!ipRateLimit.success) {
			return NextResponse.json(
				{ message: "Too many puzzle starts. Please try again later." },
				{ status: 429, headers: toRateLimitHeaders(ipRateLimit) }
			);
		}

		const parsed = await parseBody(req, puzzleChallengeBodySchema);
		if ("error" in parsed) {
			return parsed.error;
		}

		const { puzzleType } = parsed.data;
		const initialState = generateChallengeState(puzzleType);
		const startedAt = new Date();
		const expiresAt = new Date(startedAt.getTime() + PUZZLE_CHALLENGE_TTL_MS);

		const inserted = await db
			.insert(puzzleChallenges)
			.values({
				userId,
				puzzleType,
				initialState: serializeChallengeState(initialState),
				startedAt,
				expiresAt,
			})
			.returning({
				id: puzzleChallenges.id,
				startedAt: puzzleChallenges.startedAt,
				expiresAt: puzzleChallenges.expiresAt,
			});

		const challenge = inserted[0];
		if (!challenge) {
			return NextResponse.json(
				{ message: "Failed to create puzzle challenge." },
				{ status: 500 }
			);
		}

		return NextResponse.json(
			{
				challengeId: challenge.id,
				puzzleType,
				state: initialState,
				startedAt: challenge.startedAt.toISOString(),
				expiresAt: challenge.expiresAt.toISOString(),
			},
			{ status: 201, headers: toRateLimitHeaders(userRateLimit) }
		);
	} catch (error) {
		console.error("Error creating puzzle challenge:", error);
		return NextResponse.json(
			{ message: "An internal server error occurred." },
			{ status: 500 }
		);
	}
}
