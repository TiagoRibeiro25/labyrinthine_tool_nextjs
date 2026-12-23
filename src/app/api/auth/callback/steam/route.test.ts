import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("next-auth", () => ({
	getServerSession: vi.fn(),
}));

vi.mock("../../../../../lib/auth", () => ({
	authOptions: {},
}));

vi.mock("../../../../../db", () => ({
	db: {},
}));

vi.mock("../../../../../lib/oauth-utils", async (importOriginal) => {
	const actual =
		await importOriginal<typeof import("../../../../../lib/oauth-utils")>();
	return {
		...actual,
		updateUserProfile: vi.fn(),
	};
});

import { getServerSession } from "next-auth";
import { updateUserProfile } from "../../../../../lib/oauth-utils";
import { GET } from "./route";

const mockedGetServerSession = vi.mocked(getServerSession);
const mockedUpdateUserProfile = vi.mocked(updateUserProfile);

const STATE = "state-123";
const STEAM_ID = "76561198000000000";
const originalSteamApiKey = process.env.STEAM_API_KEY;

interface AssertionOptions {
	claimedId?: string;
	returnTo?: string;
	signed?: string;
}

function buildCallbackRequest(options: AssertionOptions = {}) {
	const returnToUrl = new URL("http://localhost/api/auth/callback/steam");
	returnToUrl.searchParams.set("state", STATE);

	const params = new URLSearchParams({
		"openid.mode": "id_res",
		"openid.ns": "http://specs.openid.net/auth/2.0",
		"openid.claimed_id":
			options.claimedId ??
			`https://steamcommunity.com/openid/id/${STEAM_ID}`,
		"openid.identity":
			options.claimedId ??
			`https://steamcommunity.com/openid/id/${STEAM_ID}`,
		"openid.op_endpoint": "https://steamcommunity.com/openid/login",
		"openid.response_nonce": "2026-01-01T00:00:00Znonce",
		"openid.return_to": options.returnTo ?? returnToUrl.toString(),
		"openid.signed":
			options.signed ??
			"signed,op_endpoint,claimed_id,identity,return_to,response_nonce",
		"openid.sig": "signed-value",
		state: STATE,
	});

	return new NextRequest(
		`http://localhost/api/auth/callback/steam?${params.toString()}`,
		{
			headers: {
				cookie: `steam_oauth_state=${STATE}; steam_oauth_return_to=/profile/me`,
			},
		}
	);
}

describe("Steam OAuth callback route", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(console, "error").mockImplementation(() => {});
		mockedGetServerSession.mockResolvedValue({ user: { id: "u1" } } as never);
		process.env.STEAM_API_KEY = "test-steam-key";
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	afterAll(() => {
		if (originalSteamApiKey === undefined) {
			delete process.env.STEAM_API_KEY;
		} else {
			process.env.STEAM_API_KEY = originalSteamApiKey;
		}
	});

	it("returns 401 when unauthenticated", async () => {
		mockedGetServerSession.mockResolvedValue(null);
		const fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);

		const response = await GET(buildCallbackRequest());

		expect(response.status).toBe(401);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("rejects a return_to URL pointing at another origin", async () => {
		const fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);

		const response = await GET(
			buildCallbackRequest({
				returnTo: `https://evil.example/api/auth/callback/steam?state=${STATE}`,
			})
		);

		expect(response.status).toBe(307);
		expect(fetchMock).not.toHaveBeenCalled();
		expect(mockedUpdateUserProfile).not.toHaveBeenCalled();
	});

	it("rejects a return_to URL carrying a token parameter", async () => {
		const returnToUrl = new URL("http://localhost/api/auth/callback/steam");
		returnToUrl.searchParams.set("state", STATE);
		returnToUrl.searchParams.set("token", "injected");
		const fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);

		const response = await GET(
			buildCallbackRequest({ returnTo: returnToUrl.toString() })
		);

		expect(response.status).toBe(307);
		expect(fetchMock).not.toHaveBeenCalled();
		expect(mockedUpdateUserProfile).not.toHaveBeenCalled();
	});

	it("requires claimed_id to be covered by openid.signed", async () => {
		const fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);

		const response = await GET(
			buildCallbackRequest({
				signed: "signed,op_endpoint,identity,return_to,response_nonce",
			})
		);

		expect(response.status).toBe(307);
		expect(fetchMock).not.toHaveBeenCalled();
		expect(mockedUpdateUserProfile).not.toHaveBeenCalled();
	});

	it("validates the assertion and links the Steam profile", async () => {
		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(new Response("is_valid:true", { status: 200 }))
			.mockResolvedValueOnce(
				new Response(
					JSON.stringify({
						response: {
							players: [
								{
									personaname: "SteamUser",
									profileurl: "https://steamcommunity.com/id/steamuser",
									avatarfull: "https://avatars.example/full.jpg",
								},
							],
						},
					}),
					{ status: 200 }
				)
			);
		vi.stubGlobal("fetch", fetchMock);

		const response = await GET(buildCallbackRequest());

		expect(response.status).toBe(307);
		expect(response.headers.get("location")).toBe(
			"http://localhost/profile/me"
		);
		expect(fetchMock).toHaveBeenCalledTimes(2);
		expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
			"https://steamcommunity.com/openid/login"
		);
		expect(String(fetchMock.mock.calls[1]?.[0])).toContain(
			`steamids=${STEAM_ID}`
		);
		expect(mockedUpdateUserProfile).toHaveBeenCalledWith("u1", {
			steamUsername: "SteamUser",
			steamAvatarUrl: "https://avatars.example/full.jpg",
			steamProfileUrl: "https://steamcommunity.com/id/steamuser",
		});
	});
});
