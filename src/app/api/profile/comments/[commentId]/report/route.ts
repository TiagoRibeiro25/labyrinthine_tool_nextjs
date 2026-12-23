import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "../../../../../../db";
import { profileCommentReports, profileComments } from "../../../../../../db/schema";
import { requireSession, parseBody } from "../../../../../../lib/api-helpers";
import { isBlockedBetweenUsers } from "../../../../../../lib/blocks";
import { withTransaction } from "../../../../../../lib/db-transaction";
import {
	createNotifications,
	getAdministratorUserIds,
} from "../../../../../../lib/social";
import { rateLimit, toRateLimitHeaders } from "../../../../../../lib/rate-limit";
import {
	profileCommentReportBodySchema,
	uuidSchema,
} from "../../../../../../lib/validation";

function isUniqueViolation(error: unknown) {
	return (
		typeof error === "object" &&
		error !== null &&
		"code" in error &&
		(error as { code?: string }).code === "23505"
	);
}

export async function POST(
	req: Request,
	context: { params: Promise<{ commentId: string }> }
) {
	try {
		const auth = await requireSession();
		if ("error" in auth) return auth.error;

		const userId = auth.userId;
		const { commentId: rawCommentId } = await context.params;
		const commentIdParsed = uuidSchema.safeParse(rawCommentId);
		if (!commentIdParsed.success) {
			return NextResponse.json(
				{ message: "Invalid comment ID." },
				{ status: 400 }
			);
		}
		const commentId = commentIdParsed.data;

		const reportRateLimit = rateLimit({
			key: `profile-comments:report:${userId}`,
			limit: 10,
			windowMs: 10 * 60 * 1000,
		});

		if (!reportRateLimit.success) {
			return NextResponse.json(
				{ message: "Too many reports in a short period. Please try again later." },
				{ status: 429, headers: toRateLimitHeaders(reportRateLimit) }
			);
		}

		const parsed = await parseBody(req, profileCommentReportBodySchema);
		if ("error" in parsed) {
			return NextResponse.json(
				{ message: "Invalid JSON body." },
				{ status: 400, headers: toRateLimitHeaders(reportRateLimit) }
			);
		}

		const commentRows = await db
			.select({
				id: profileComments.id,
				authorUserId: profileComments.authorUserId,
				profileUserId: profileComments.profileUserId,
			})
			.from(profileComments)
			.where(eq(profileComments.id, commentId))
			.limit(1);

		const comment = commentRows[0];
		if (!comment) {
			return NextResponse.json(
				{ message: "Comment not found." },
				{ status: 404, headers: toRateLimitHeaders(reportRateLimit) }
			);
		}

		if (comment.authorUserId === userId) {
			return NextResponse.json(
				{ message: "You cannot report your own comment." },
				{ status: 400, headers: toRateLimitHeaders(reportRateLimit) }
			);
		}

		const blockedWithAuthor = await isBlockedBetweenUsers(userId, comment.authorUserId);
		const blockedWithOwner =
			comment.profileUserId === userId
				? false
				: await isBlockedBetweenUsers(userId, comment.profileUserId);
		if (blockedWithAuthor || blockedWithOwner) {
			return NextResponse.json(
				{ message: "You cannot interact with this comment." },
				{ status: 403, headers: toRateLimitHeaders(reportRateLimit) }
			);
		}

		const outcome = await withTransaction(async (tx) => {
			const existingRows = await tx
				.select({ id: profileCommentReports.id })
				.from(profileCommentReports)
				.where(
					and(
						eq(profileCommentReports.commentId, commentId),
						eq(profileCommentReports.reporterUserId, userId)
					)
				)
				.limit(1);

			if (existingRows.length > 0) {
				return "duplicate" as const;
			}

			await tx.insert(profileCommentReports).values({
				commentId,
				reporterUserId: userId,
				reason: parsed.data.reason,
			});

			const administratorIds = await getAdministratorUserIds(tx);
			if (administratorIds.length > 0) {
				await createNotifications(
					administratorIds.map((administratorId) => ({
						userId: administratorId,
						actorUserId: userId,
						type: "profile_comment_report",
						title: "Profile comment reported",
						message: "A profile comment was reported and needs review.",
						href: "/admin?reportedCommentsPage=1",
					})),
					tx
				);
			}

			return "reported" as const;
		});

		if (outcome === "duplicate") {
			return NextResponse.json(
				{ message: "You already reported this comment." },
				{ status: 400, headers: toRateLimitHeaders(reportRateLimit) }
			);
		}

		return NextResponse.json(
			{ message: "Comment reported." },
			{ status: 201, headers: toRateLimitHeaders(reportRateLimit) }
		);
	} catch (error) {
		if (isUniqueViolation(error)) {
			return NextResponse.json(
				{ message: "You already reported this comment." },
				{ status: 400 }
			);
		}
		console.error("Error reporting profile comment:", error);
		return NextResponse.json(
			{ message: "An internal server error occurred." },
			{ status: 500 }
		);
	}
}
