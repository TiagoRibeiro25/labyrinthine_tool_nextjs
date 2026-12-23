import bcrypt from "bcryptjs";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { DISCORD_ONBOARDING_COOKIE } from "../../../../../constants/auth";
import { db } from "../../../../../db";
import { discordOnboardingSessions, users } from "../../../../../db/schema";
import { withTransaction } from "../../../../../lib/db-transaction";
import {
	createDiscordLoginToken,
	hashDiscordOnboardingSessionToken,
} from "../../../../../lib/discord-auth";
import {
	discordOnboardingBodySchema,
	getFirstZodErrorMessage,
	usernameSchema,
} from "../../../../../lib/validation";

function isUniqueViolation(error: unknown) {
	return (
		typeof error === "object" &&
		error !== null &&
		"code" in error &&
		(error as { code?: string }).code === "23505"
	);
}

function clearOnboardingCookie(response: NextResponse) {
	response.cookies.set({
		name: DISCORD_ONBOARDING_COOKIE,
		value: "",
		httpOnly: true,
		secure: process.env.NODE_ENV === "production",
		sameSite: "lax",
		path: "/",
		maxAge: 0,
		expires: new Date(0),
	});
	return response;
}

async function getOnboardingSession() {
	const cookieStore = await cookies();
	const token = cookieStore.get(DISCORD_ONBOARDING_COOKIE)?.value?.trim();
	if (!token) {
		return null;
	}

	const tokenHash = hashDiscordOnboardingSessionToken(token);
	const rows = await db
		.select({
			id: discordOnboardingSessions.id,
			tokenHash: discordOnboardingSessions.tokenHash,
			discordId: discordOnboardingSessions.discordId,
			preferredAccountUsername: discordOnboardingSessions.preferredAccountUsername,
			discordDisplayName: discordOnboardingSessions.discordDisplayName,
			discordAvatarUrl: discordOnboardingSessions.discordAvatarUrl,
		})
		.from(discordOnboardingSessions)
		.where(
			and(
				eq(discordOnboardingSessions.tokenHash, tokenHash),
				isNull(discordOnboardingSessions.usedAt),
				gt(discordOnboardingSessions.expiresAt, new Date())
			)
		)
		.limit(1);

	return rows[0] ?? null;
}

export async function GET() {
	try {
		const session = await getOnboardingSession();
		if (!session) {
			return NextResponse.json(
				{ message: "Discord onboarding session is invalid or expired." },
				{ status: 400 }
			);
		}

		return NextResponse.json({
			discordDisplayName: session.discordDisplayName,
			preferredAccountUsername: session.preferredAccountUsername,
			discordAvatarUrl: session.discordAvatarUrl,
		});
	} catch (error) {
		console.error("Discord onboarding GET failed:", error);
		return NextResponse.json(
			{ message: "An internal server error occurred." },
			{ status: 500 }
		);
	}
}

type OnboardingOutcome =
	| { kind: "existing"; loginToken: string }
	| { kind: "created"; loginToken: string; id: string; username: string };

export async function POST(req: Request) {
	try {
		let body: unknown;
		try {
			body = await req.json();
		} catch {
			return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
		}

		const parsed = discordOnboardingBodySchema.safeParse(body);
		if (!parsed.success) {
			return NextResponse.json(
				{ message: getFirstZodErrorMessage(parsed.error) },
				{ status: 400 }
			);
		}

		const secret = process.env.NEXTAUTH_SECRET;
		if (!secret) {
			return NextResponse.json(
				{ message: "Server auth secret is not configured." },
				{ status: 500 }
			);
		}

		const onboardingSession = await getOnboardingSession();
		if (!onboardingSession) {
			return NextResponse.json(
				{ message: "Discord onboarding session is invalid or expired." },
				{ status: 400 }
			);
		}

		const chosenUsernameRaw =
			parsed.data.username?.trim() ||
			onboardingSession.preferredAccountUsername.trim();

		const usernameParse = usernameSchema.safeParse(chosenUsernameRaw);
		if (!usernameParse.success) {
			return NextResponse.json(
				{ message: getFirstZodErrorMessage(usernameParse.error) },
				{ status: 400 }
			);
		}

		const chosenUsername = usernameParse.data;
		const generatedPassword = crypto.randomUUID();
		const hashedPassword = await bcrypt.hash(generatedPassword, 10);

		let outcome: OnboardingOutcome | null = null;
		try {
			outcome = await withTransaction<OnboardingOutcome | null>(async (tx) => {
				const now = new Date();
				const claimedRows = await tx
					.update(discordOnboardingSessions)
					.set({ usedAt: now })
					.where(
						and(
							eq(discordOnboardingSessions.id, onboardingSession.id),
							isNull(discordOnboardingSessions.usedAt),
							gt(discordOnboardingSessions.expiresAt, now)
						)
					)
					.returning({
						id: discordOnboardingSessions.id,
						discordId: discordOnboardingSessions.discordId,
						discordDisplayName: discordOnboardingSessions.discordDisplayName,
						discordAvatarUrl: discordOnboardingSessions.discordAvatarUrl,
					});

				const claimed = claimedRows[0];
				if (!claimed) {
					return null;
				}

				const existingDiscordUserResult = await tx
					.select({ id: users.id, username: users.username })
					.from(users)
					.where(sql`${users.discordId} = ${claimed.discordId}`)
					.limit(1);

				const existingDiscordUser = existingDiscordUserResult[0];
				if (existingDiscordUser) {
					return {
						kind: "existing",
						loginToken: createDiscordLoginToken(
							{ userId: existingDiscordUser.id },
							secret
						),
					};
				}

				const inserted = await tx
					.insert(users)
					.values({
						username: chosenUsername,
						password: hashedPassword,
						profilePictureId: "1",
						profileBannerId: "chap1",
						createdViaDiscord: true,
						discordId: claimed.discordId,
						discordUsername: claimed.discordDisplayName,
						discordAvatarUrl: claimed.discordAvatarUrl,
						useDiscordAvatar: claimed.discordAvatarUrl !== null,
					})
					.returning({ id: users.id, username: users.username });

				const createdUser = inserted[0];
				if (!createdUser) {
					throw new Error("Failed to create account.");
				}

				return {
					kind: "created",
					id: createdUser.id,
					username: createdUser.username,
					loginToken: createDiscordLoginToken({ userId: createdUser.id }, secret),
				};
			});
		} catch (error) {
			if (isUniqueViolation(error)) {
				return NextResponse.json(
					{ message: "A user with this username already exists." },
					{ status: 409 }
				);
			}
			throw error;
		}

		if (!outcome) {
			return clearOnboardingCookie(
				NextResponse.json(
					{ message: "Discord onboarding session is invalid, expired, or already used." },
					{ status: 400 }
				)
			);
		}

		const response =
			outcome.kind === "existing"
				? NextResponse.json(
						{
							message: "Discord account already linked. Signing in.",
							loginToken: outcome.loginToken,
						},
						{ status: 200 }
					)
				: NextResponse.json(
						{
							message: "Account created successfully.",
							loginToken: outcome.loginToken,
						},
						{ status: 201 }
					);

		return clearOnboardingCookie(response);
	} catch (error) {
		console.error("Discord onboarding POST failed:", error);
		return NextResponse.json(
			{ message: "An internal server error occurred." },
			{ status: 500 }
		);
	}
}
