import { and, asc, desc, eq, gt, isNull } from "drizzle-orm";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import {
	PUZZLE_MIN_DURATION_MS,
	PUZZLE_TYPE_VALUES,
} from "../../../../constants/puzzles";
import { db } from "../../../../db";
import { puzzleChallenges, puzzleScores } from "../../../../db/schema";
import { authOptions } from "../../../../lib/auth";
import { withTransaction } from "../../../../lib/db-transaction";
import {
	getPuzzleLabel,
	isBetterPuzzleScore,
} from "../../../../lib/puzzles";
import {
	parseChallengeState,
	replayPuzzleMoves,
} from "../../../../lib/puzzle-challenges";
import { rateLimit, toRateLimitHeaders } from "../../../../lib/rate-limit";
import { getClientIpFromHeaders } from "../../../../lib/request";
import { createNotifications, recordActivityEvent } from "../../../../lib/social";
import {
	getFirstZodErrorMessage,
	puzzleScoreBodySchema,
	puzzleScoreQuerySchema,
} from "../../../../lib/validation";

export async function GET(req: Request) {
	try {
		const session = await getServerSession(authOptions);
		const sessionUser = session?.user as { id?: string } | undefined;

		if (!sessionUser?.id) {
			return NextResponse.json(
				{
					signedIn: false,
					bestByPuzzle: {},
					recentScores: [],
				},
				{ status: 200 }
			);
		}

		const userId = sessionUser.id;

		const url = new URL(req.url);
		const parsed = puzzleScoreQuerySchema.safeParse({
			puzzleType: url.searchParams.get("puzzleType") ?? undefined,
		});

		if (!parsed.success) {
			return NextResponse.json(
				{ message: getFirstZodErrorMessage(parsed.error) },
				{ status: 400 }
			);
		}

		const selectedPuzzle = parsed.data.puzzleType;
		const puzzleTypes = selectedPuzzle ? [selectedPuzzle] : PUZZLE_TYPE_VALUES;

		const bestEntries = await Promise.all(
			puzzleTypes.map(async (puzzleType) => {
				const rows = await db
					.select({
						id: puzzleScores.id,
						puzzleType: puzzleScores.puzzleType,
						moves: puzzleScores.moves,
						durationMs: puzzleScores.durationMs,
						createdAt: puzzleScores.createdAt,
					})
					.from(puzzleScores)
					.where(
						and(eq(puzzleScores.userId, userId), eq(puzzleScores.puzzleType, puzzleType))
					)
					.orderBy(
						asc(puzzleScores.durationMs),
						asc(puzzleScores.moves),
						desc(puzzleScores.createdAt)
					)
					.limit(1);

				return rows[0] ?? null;
			})
		);

		const recentScores = await db
			.select({
				id: puzzleScores.id,
				puzzleType: puzzleScores.puzzleType,
				moves: puzzleScores.moves,
				durationMs: puzzleScores.durationMs,
				createdAt: puzzleScores.createdAt,
			})
			.from(puzzleScores)
			.where(
				selectedPuzzle
					? and(
							eq(puzzleScores.userId, userId),
							eq(puzzleScores.puzzleType, selectedPuzzle)
						)
					: eq(puzzleScores.userId, userId)
			)
			.orderBy(desc(puzzleScores.createdAt))
			.limit(10);

		return NextResponse.json(
			{
				signedIn: true,
				bestByPuzzle: bestEntries.reduce<Record<string, unknown>>((acc, item) => {
					if (item) {
						acc[item.puzzleType] = item;
					}
					return acc;
				}, {}),
				recentScores,
			},
			{ status: 200 }
		);
	} catch (error) {
		console.error("Error fetching puzzle scores:", error);
		return NextResponse.json(
			{ message: "An internal server error occurred." },
			{ status: 500 }
		);
	}
}

type ScoreOutcome =
	| { kind: "error"; status: number; message: string }
	| {
			kind: "not-best";
			moves: number;
			durationMs: number;
	  }
	| {
			kind: "saved";
			moves: number;
			durationMs: number;
	  };

export async function POST(req: Request) {
	try {
		const session = await getServerSession(authOptions);
		const sessionUser = session?.user as
			| { id?: string; name?: string | null }
			| undefined;

		if (!sessionUser?.id) {
			return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
		}

		const userId = sessionUser.id;
		const clientIp = getClientIpFromHeaders(req.headers);

		const userRateLimit = rateLimit({
			key: `puzzles:score:user:${userId}`,
			limit: 60,
			windowMs: 10 * 60 * 1000,
		});
		if (!userRateLimit.success) {
			return NextResponse.json(
				{ message: "Too many puzzle score submissions. Please try again later." },
				{ status: 429, headers: toRateLimitHeaders(userRateLimit) }
			);
		}

		const ipRateLimit = rateLimit({
			key: `puzzles:score:ip:${clientIp}`,
			limit: 180,
			windowMs: 10 * 60 * 1000,
		});
		if (!ipRateLimit.success) {
			return NextResponse.json(
				{ message: "Too many puzzle score submissions. Please try again later." },
				{ status: 429, headers: toRateLimitHeaders(ipRateLimit) }
			);
		}

		let body: unknown;
		try {
			body = await req.json();
		} catch {
			return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
		}

		const parsed = puzzleScoreBodySchema.safeParse(body);
		if (!parsed.success) {
			return NextResponse.json(
				{ message: getFirstZodErrorMessage(parsed.error) },
				{ status: 400 }
			);
		}

		const { puzzleType, challengeId, moves } = parsed.data;

		const outcome = await withTransaction<ScoreOutcome>(async (tx) => {
			const now = new Date();
			// Atomically claim a fresh, unexpired, unused challenge belonging to this user.
			const claimedRows = await tx
				.update(puzzleChallenges)
				.set({ completedAt: now })
				.where(
					and(
						eq(puzzleChallenges.id, challengeId),
						eq(puzzleChallenges.userId, userId),
						eq(puzzleChallenges.puzzleType, puzzleType),
						isNull(puzzleChallenges.completedAt),
						gt(puzzleChallenges.expiresAt, now)
					)
				)
				.returning({
					id: puzzleChallenges.id,
					puzzleType: puzzleChallenges.puzzleType,
					initialState: puzzleChallenges.initialState,
					startedAt: puzzleChallenges.startedAt,
					expiresAt: puzzleChallenges.expiresAt,
				});

			const challenge = claimedRows[0];
			if (!challenge) {
				return {
					kind: "error",
					status: 400,
					message: "Puzzle challenge is invalid, expired, or already used.",
				};
			}

			if (challenge.puzzleType !== puzzleType) {
				return {
					kind: "error",
					status: 400,
					message: "Puzzle challenge does not match the submitted puzzle type.",
				};
			}

			const durationMs = now.getTime() - challenge.startedAt.getTime();
			if (!Number.isFinite(durationMs) || durationMs < PUZZLE_MIN_DURATION_MS) {
				return {
					kind: "error",
					status: 400,
					message: "Puzzle run was completed too quickly to be accepted.",
				};
			}

			const initialState = parseChallengeState(
				challenge.puzzleType,
				challenge.initialState
			);
			if (!initialState) {
				return {
					kind: "error",
					status: 400,
					message: "Puzzle challenge state is invalid.",
				};
			}

			const replay = replayPuzzleMoves(puzzleType, initialState, moves);
			if (!replay.valid) {
				return {
					kind: "error",
					status: 400,
					message: "Submitted moves are invalid for this puzzle.",
				};
			}
			if (!replay.solved) {
				return {
					kind: "error",
					status: 400,
					message: "Submitted moves do not solve the puzzle.",
				};
			}

			const moveCount = moves.length;

			const previousBestRows = await tx
				.select({ moves: puzzleScores.moves, durationMs: puzzleScores.durationMs })
				.from(puzzleScores)
				.where(
					and(eq(puzzleScores.userId, userId), eq(puzzleScores.puzzleType, puzzleType))
				)
				.orderBy(asc(puzzleScores.durationMs), asc(puzzleScores.moves))
				.limit(1);

			const previousBest = previousBestRows[0];
			const personalBest = isBetterPuzzleScore(previousBest, {
				moves: moveCount,
				durationMs,
			});

			if (!personalBest) {
				return { kind: "not-best", moves: moveCount, durationMs };
			}

			await tx.insert(puzzleScores).values({
				userId,
				puzzleType,
				moves: moveCount,
				durationMs,
			});

			await recordActivityEvent(
				{
					actorUserId: userId,
					eventType: "puzzle_completed",
					puzzleType,
					scoreValue: moveCount,
					metadata: `${getPuzzleLabel(puzzleType)} personal best: ${moveCount} moves in ${Math.round(durationMs / 1000)}s.`,
				},
				tx
			);

			await createNotifications(
				[
					{
						userId,
						actorUserId: userId,
						type: "puzzle_personal_best",
						title: `New ${getPuzzleLabel(puzzleType)} personal best`,
						message: `${moveCount} moves in ${Math.round(durationMs / 1000)}s.`,
						href: `/puzzles/${puzzleType}`,
					},
				],
				tx
			);

			return { kind: "saved", moves: moveCount, durationMs };
		});

		if (outcome.kind === "error") {
			return NextResponse.json(
				{ message: outcome.message },
				{ status: outcome.status, headers: toRateLimitHeaders(userRateLimit) }
			);
		}

		if (outcome.kind === "not-best") {
			return NextResponse.json(
				{
					message: "Run completed, but it did not beat your personal best.",
					personalBest: false,
					saved: false,
					score: {
						puzzleType,
						moves: outcome.moves,
						durationMs: outcome.durationMs,
					},
				},
				{ status: 200, headers: toRateLimitHeaders(userRateLimit) }
			);
		}

		return NextResponse.json(
			{
				message: "Puzzle personal best saved.",
				personalBest: true,
				saved: true,
				score: {
					puzzleType,
					moves: outcome.moves,
					durationMs: outcome.durationMs,
				},
			},
			{ status: 201, headers: toRateLimitHeaders(userRateLimit) }
		);
	} catch (error) {
		console.error("Error saving puzzle score:", error);
		return NextResponse.json(
			{ message: "An internal server error occurred." },
			{ status: 500 }
		);
	}
}
