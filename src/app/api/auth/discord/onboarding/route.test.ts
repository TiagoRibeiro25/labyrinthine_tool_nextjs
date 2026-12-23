import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("bcryptjs", () => ({
	default: {
		hash: vi.fn(),
	},
}));

vi.mock("next/headers", () => ({
	cookies: vi.fn(),
}));

vi.mock("../../../../../db", () => ({
	db: {
		select: vi.fn(),
		insert: vi.fn(),
		update: vi.fn(),
		delete: vi.fn(),
		transaction: vi.fn(),
	},
}));

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { DISCORD_ONBOARDING_COOKIE } from "../../../../../constants/auth";
import { db } from "../../../../../db";
import { verifyDiscordLoginToken } from "../../../../../lib/discord-auth";
import { GET, POST } from "./route";

const originalSecret = process.env.NEXTAUTH_SECRET;

const mockedBcrypt = bcrypt as unknown as {
	hash: ReturnType<typeof vi.fn>;
};
const mockedCookies = vi.mocked(cookies);
const mockedDb = db as unknown as {
	select: ReturnType<typeof vi.fn>;
	insert: ReturnType<typeof vi.fn>;
	update: ReturnType<typeof vi.fn>;
	delete: ReturnType<typeof vi.fn>;
	transaction: ReturnType<typeof vi.fn>;
};

const ONBOARDING_SESSION = {
	id: "44444444-4444-4444-8444-444444444444",
	tokenHash: "hashed-session-token",
	discordId: "discord-55",
	preferredAccountUsername: "discorduser",
	discordDisplayName: "discorduser",
	discordAvatarUrl: null,
};

function selectChain(rows: unknown[]) {
	const chain = {
		from: vi.fn(),
		where: vi.fn(),
		limit: vi.fn(),
	};
	chain.from.mockReturnValue(chain);
	chain.where.mockReturnValue(chain);
	chain.limit.mockResolvedValue(rows);
	return chain;
}

function queueSelects(...results: unknown[][]) {
	let index = 0;
	mockedDb.select.mockImplementation(() => {
		const rows = results[index] ?? [];
		index += 1;
		return selectChain(rows);
	});
}

function mockClaim(rows: unknown[]) {
	const returning = vi.fn().mockResolvedValue(rows);
	const where = vi.fn().mockReturnValue({ returning });
	const set = vi.fn().mockReturnValue({ where });
	mockedDb.update.mockReturnValue({ set });
	return { set, where, returning };
}

function mockUserInsert(rows: unknown[]) {
	const returning = vi.fn().mockResolvedValue(rows);
	const values = vi.fn().mockReturnValue({ returning });
	mockedDb.insert.mockReturnValue({ values });
	return { values, returning };
}

function requestWithBody(body: unknown) {
	return new Request("http://localhost/api/auth/discord/onboarding", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

describe("Discord onboarding route", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(console, "error").mockImplementation(() => {});
		process.env.NEXTAUTH_SECRET = "test-secret";
		mockedBcrypt.hash.mockResolvedValue("hashed-password");
		mockedCookies.mockResolvedValue({
			get: vi.fn((name: string) =>
				name === DISCORD_ONBOARDING_COOKIE
					? { value: "session-token" }
					: undefined
			),
		} as never);
		mockedDb.transaction.mockImplementation(async (callback) =>
			callback(mockedDb)
		);
	});

	afterAll(() => {
		if (originalSecret === undefined) {
			delete process.env.NEXTAUTH_SECRET;
		} else {
			process.env.NEXTAUTH_SECRET = originalSecret;
		}
	});

	it("rejects GET without the onboarding cookie", async () => {
		mockedCookies.mockResolvedValue({
			get: vi.fn(() => undefined),
		} as never);

		const response = await GET();

		expect(response.status).toBe(400);
		expect(mockedDb.select).not.toHaveBeenCalled();
	});

	it("returns the onboarding preview from the cookie session", async () => {
		queueSelects([ONBOARDING_SESSION]);

		const response = await GET();
		const payload = (await response.json()) as {
			discordDisplayName: string;
			preferredAccountUsername: string;
		};

		expect(response.status).toBe(200);
		expect(payload.discordDisplayName).toBe("discorduser");
		expect(payload.preferredAccountUsername).toBe("discorduser");
	});

	it("rejects invalid POST payloads before reading the session", async () => {
		const response = await POST(requestWithBody({ username: "x" }));

		expect(response.status).toBe(400);
		expect(mockedDb.select).not.toHaveBeenCalled();
	});

	it("creates an account, marks the session used, and clears the cookie", async () => {
		queueSelects([ONBOARDING_SESSION], []);
		mockClaim([ONBOARDING_SESSION]);
		const { values } = mockUserInsert([
			{ id: "new-user", username: "chosen-name" },
		]);

		const response = await POST(
			requestWithBody({ username: "chosen-name" })
		);
		const payload = (await response.json()) as { loginToken: string };

		expect(response.status).toBe(201);
		expect(mockedDb.transaction).toHaveBeenCalledTimes(1);
		expect(values).toHaveBeenCalledWith(
			expect.objectContaining({
				username: "chosen-name",
				password: "hashed-password",
				createdViaDiscord: true,
				discordId: "discord-55",
				discordUsername: "discorduser",
				useDiscordAvatar: false,
			})
		);
		expect(verifyDiscordLoginToken(payload.loginToken, "test-secret")).toEqual(
			expect.objectContaining({ userId: "new-user" })
		);
		const setCookie = response.headers.get("set-cookie") ?? "";
		expect(setCookie).toContain(`${DISCORD_ONBOARDING_COOKIE}=`);
		expect(setCookie).toMatch(/Max-Age=0/i);
	});

	it("signs in an existing linked Discord account without creating a user", async () => {
		queueSelects(
			[ONBOARDING_SESSION],
			[{ id: "existing-user", username: "existing" }]
		);
		mockClaim([ONBOARDING_SESSION]);

		const response = await POST(requestWithBody({}));
		const payload = (await response.json()) as { loginToken: string };

		expect(response.status).toBe(200);
		expect(mockedDb.insert).not.toHaveBeenCalled();
		expect(verifyDiscordLoginToken(payload.loginToken, "test-secret")).toEqual(
			expect.objectContaining({ userId: "existing-user" })
		);
	});

	it("rejects a replayed onboarding session", async () => {
		queueSelects([ONBOARDING_SESSION]);
		mockClaim([]);

		const response = await POST(requestWithBody({}));

		expect(response.status).toBe(400);
		expect(mockedDb.insert).not.toHaveBeenCalled();
		expect(response.headers.get("set-cookie") ?? "").toContain(
			`${DISCORD_ONBOARDING_COOKIE}=`
		);
	});

	it("returns 409 when the chosen username is already taken", async () => {
		queueSelects([ONBOARDING_SESSION], []);
		mockClaim([ONBOARDING_SESSION]);
		const returning = vi.fn().mockRejectedValue({ code: "23505" });
		const values = vi.fn().mockReturnValue({ returning });
		mockedDb.insert.mockReturnValue({ values });

		const response = await POST(
			requestWithBody({ username: "taken-name" })
		);

		expect(response.status).toBe(409);
	});
});
