import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-auth", () => ({
	getServerSession: vi.fn(),
}));

vi.mock("../../../../db", () => ({
	db: {
		insert: vi.fn(),
	},
}));

vi.mock("../../../../lib/rate-limit", () => ({
	rateLimit: vi.fn(),
	toRateLimitHeaders: vi.fn(() => ({ "X-RateLimit-Limit": "120" })),
}));

import { getServerSession } from "next-auth";
import {
	PUZZLE_CHALLENGE_TTL_MS,
	PUZZLE_TYPES,
} from "../../../../constants/puzzles";
import { db } from "../../../../db";
import { rateLimit } from "../../../../lib/rate-limit";
import { POST } from "./route";

const mockedGetServerSession = vi.mocked(getServerSession);
const mockedRateLimit = vi.mocked(rateLimit);
const mockedDb = db as unknown as {
	insert: ReturnType<typeof vi.fn>;
};

const FIXED_NOW = new Date("2026-01-01T00:00:00.000Z").getTime();
const CHALLENGE_ID = "11111111-1111-4111-8111-111111111111";

function requestWithBody(body: unknown) {
	return new Request("http://localhost/api/puzzles/challenge", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"x-forwarded-for": "203.0.113.10",
		},
		body: JSON.stringify(body),
	});
}

describe("puzzle challenge route", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.useFakeTimers();
		vi.setSystemTime(FIXED_NOW);
		vi.spyOn(console, "error").mockImplementation(() => {});
		mockedGetServerSession.mockResolvedValue({ user: { id: "u1" } } as never);
		mockedRateLimit.mockReturnValue({
			success: true,
			limit: 120,
			remaining: 119,
			resetAt: 10,
			retryAfterMs: 0,
		});

		const returning = vi.fn().mockResolvedValue([
			{
				id: CHALLENGE_ID,
				startedAt: new Date(FIXED_NOW),
				expiresAt: new Date(FIXED_NOW + PUZZLE_CHALLENGE_TTL_MS),
			},
		]);
		const values = vi.fn().mockReturnValue({ returning });
		mockedDb.insert.mockReturnValue({ values });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("returns 401 when unauthenticated", async () => {
		mockedGetServerSession.mockResolvedValue(null);

		const response = await POST(
			requestWithBody({ puzzleType: PUZZLE_TYPES.LIGHTS_OUT })
		);

		expect(response.status).toBe(401);
		expect(mockedDb.insert).not.toHaveBeenCalled();
	});

	it("returns 429 when the rate limit is exceeded", async () => {
		mockedRateLimit.mockReturnValueOnce({
			success: false,
			limit: 120,
			remaining: 0,
			resetAt: 10,
			retryAfterMs: 1000,
		});

		const response = await POST(
			requestWithBody({ puzzleType: PUZZLE_TYPES.LIGHTS_OUT })
		);

		expect(response.status).toBe(429);
		expect(mockedDb.insert).not.toHaveBeenCalled();
	});

	it("returns 400 for an invalid puzzle type", async () => {
		const response = await POST(requestWithBody({ puzzleType: "unknown" }));

		expect(response.status).toBe(400);
		expect(mockedDb.insert).not.toHaveBeenCalled();
	});

	it("issues a lights-out challenge with a serialized initial state", async () => {
		const response = await POST(
			requestWithBody({ puzzleType: PUZZLE_TYPES.LIGHTS_OUT })
		);
		const payload = (await response.json()) as {
			challengeId: string;
			puzzleType: string;
			state: boolean[];
			startedAt: string;
			expiresAt: string;
		};

		expect(response.status).toBe(201);
		expect(payload.challengeId).toBe(CHALLENGE_ID);
		expect(payload.puzzleType).toBe(PUZZLE_TYPES.LIGHTS_OUT);
		expect(payload.state).toHaveLength(9);
		expect(payload.state.every((cell) => typeof cell === "boolean")).toBe(true);
		expect(payload.startedAt).toBe(new Date(FIXED_NOW).toISOString());
		expect(payload.expiresAt).toBe(
			new Date(FIXED_NOW + PUZZLE_CHALLENGE_TTL_MS).toISOString()
		);

		const insertArg = mockedDb.insert.mock.results[0]?.value as {
			values: ReturnType<typeof vi.fn>;
		};
		expect(insertArg.values).toHaveBeenCalledWith(
			expect.objectContaining({
				userId: "u1",
				puzzleType: PUZZLE_TYPES.LIGHTS_OUT,
				initialState: JSON.stringify(payload.state),
			})
		);
	});

	it("issues a slider-puzzle challenge with a valid tile permutation", async () => {
		const response = await POST(
			requestWithBody({ puzzleType: PUZZLE_TYPES.SLIDER_PUZZLE })
		);
		const payload = (await response.json()) as {
			state: number[];
		};

		expect(response.status).toBe(201);
		expect(payload.state).toHaveLength(9);
		expect([...payload.state].sort((a, b) => a - b)).toEqual([
			0, 1, 2, 3, 4, 5, 6, 7, 8,
		]);
	});
});
