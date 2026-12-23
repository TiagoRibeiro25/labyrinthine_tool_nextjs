import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import {
	STEAM_OAUTH_RETURN_TO_COOKIE,
	STEAM_OAUTH_STATE_COOKIE,
} from "../../../../../constants/auth";
import { authOptions } from "../../../../../lib/auth";
import { sanitizeReturnTo, createCleanupRedirect, updateUserProfile } from "../../../../../lib/oauth-utils";

interface SteamPlayerSummary {
	personaname?: string;
	profileurl?: string;
	avatar?: string;
	avatarmedium?: string;
	avatarfull?: string;
}

interface SteamPlayerSummaryResponse {
	response?: {
		players?: SteamPlayerSummary[];
	};
}

function getSteamIdFromClaimedId(claimedId: string | null): string | null {
	if (!claimedId) {
		return null;
	}

	const match = claimedId.match(/^https?:\/\/steamcommunity\.com\/openid\/id\/(\d+)$/i);
	return match?.[1] ?? null;
}

export async function GET(req: NextRequest) {
	const returnTo = sanitizeReturnTo(req.cookies.get(STEAM_OAUTH_RETURN_TO_COOKIE)?.value);
	const expectedState = req.cookies.get(STEAM_OAUTH_STATE_COOKIE)?.value;
	const state = req.nextUrl.searchParams.get("state");
	const steamApiKey = process.env.STEAM_API_KEY;

	const session = await getServerSession(authOptions);
	const sessionUser = session?.user as { id?: string } | undefined;

	if (!session || !sessionUser?.id) {
		return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
	}

	if (!expectedState || !state || expectedState !== state) {
		return createCleanupRedirect(req, returnTo, STEAM_OAUTH_STATE_COOKIE, STEAM_OAUTH_RETURN_TO_COOKIE);
	}

	if (!steamApiKey) {
		return NextResponse.json(
			{ message: "Steam OAuth is not configured." },
			{ status: 500 }
		);
	}

	try {
		const params = req.nextUrl.searchParams;
		const mode = params.get("openid.mode");
		const ns = params.get("openid.ns");
		const claimedId = params.get("openid.claimed_id");
		const identity = params.get("openid.identity");
		const returnToParam = params.get("openid.return_to");
		const signedFields = new Set(
			(params.get("openid.signed") ?? "")
				.split(",")
				.map((field) => field.trim())
				.filter(Boolean)
				.map((field) =>
					field.startsWith("openid.") ? field.slice("openid.".length) : field
				)
		);
		const requiredSignedFields = [
			"claimed_id",
			"identity",
			"op_endpoint",
			"response_nonce",
			"return_to",
			"signed",
		];

		if (
			mode !== "id_res" ||
			ns !== "http://specs.openid.net/auth/2.0" ||
			!claimedId ||
			!identity ||
			!returnToParam ||
			requiredSignedFields.some((field) => !signedFields.has(field))
		) {
			throw new Error("Steam OpenID assertion is missing required signed fields.");
		}

		const returnToUrl = new URL(returnToParam);
		const expectedCallbackUrl = new URL("/api/auth/callback/steam", req.nextUrl.origin);
		if (
			returnToUrl.origin !== expectedCallbackUrl.origin ||
			returnToUrl.pathname !== expectedCallbackUrl.pathname ||
			returnToUrl.searchParams.get("state") !== state ||
			returnToUrl.searchParams.has("token")
		) {
			throw new Error("Steam OpenID return_to URL does not match this callback.");
		}

		const validationParams = new URLSearchParams(req.nextUrl.searchParams);
		validationParams.set("openid.mode", "check_authentication");

		const validationResponse = await fetch("https://steamcommunity.com/openid/login", {
			method: "POST",
			headers: {
				"Content-Type": "application/x-www-form-urlencoded",
			},
			body: validationParams,
		});

		if (!validationResponse.ok) {
			throw new Error(`Steam OpenID verification failed (${validationResponse.status}).`);
		}

		const validationText = await validationResponse.text();
		if (!validationText.includes("is_valid:true")) {
			throw new Error("Steam OpenID assertion is invalid.");
		}

		const steamId = getSteamIdFromClaimedId(claimedId);
		if (!steamId) {
			throw new Error("Steam OpenID response missing a valid Steam ID.");
		}

		const profileResponse = await fetch(
			`https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/?key=${encodeURIComponent(
				steamApiKey
			)}&steamids=${encodeURIComponent(steamId)}`
		);

		if (!profileResponse.ok) {
			throw new Error(`Steam profile fetch failed (${profileResponse.status}).`);
		}

		const profileData = (await profileResponse.json()) as SteamPlayerSummaryResponse;
		const steamProfile = profileData.response?.players?.[0];
		const steamUsername = steamProfile?.personaname || null;
		const steamAvatarUrl =
			steamProfile?.avatarfull ||
			steamProfile?.avatarmedium ||
			steamProfile?.avatar ||
			null;
		const steamProfileUrl =
			steamProfile?.profileurl || `https://steamcommunity.com/profiles/${steamId}`;

		await updateUserProfile(sessionUser.id, {
			steamUsername,
			steamAvatarUrl,
			steamProfileUrl,
		});
	} catch (error) {
		console.error("Steam OAuth callback failed:", error);
	}

	return createCleanupRedirect(req, returnTo, STEAM_OAUTH_STATE_COOKIE, STEAM_OAUTH_RETURN_TO_COOKIE);
}
