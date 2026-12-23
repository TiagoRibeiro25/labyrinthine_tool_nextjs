import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-auth", () => ({
	getServerSession: vi.fn(),
}));

vi.mock("../../../../../../db", () => ({
	db: {
		select: vi.fn(),
		insert: vi.fn(),
	},
}));

vi.mock("../../../../../../lib/blocks", () => ({
	isBlockedBetweenUsers: vi.fn(),
}));

import { getServerSession } from "next-auth";
import { db } from "../../../../../../db";
import { isBlockedBetweenUsers } from "../../../../../../lib/blocks";
import { POST } from "./route";

const mockedGetServerSession = vi.mocked(getServerSession);
const mockedIsBlockedBetweenUsers = vi.mocked(isBlockedBetweenUsers);
const mockedDb = db as unknown as {
	select: ReturnType<typeof vi.fn>;
	insert: ReturnType<typeof vi.fn>;
};

const COMMENT_ID = "33333333-3333-4333-8333-333333333333";

function requestWithBody(body: unknown) {
	return new Request(
		`http://localhost/api/profile/comments/${COMMENT_ID}/report`,
		{
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body),
		}
	);
}

function queueSelects(...results: unknown[][]) {
	let index = 0;
	mockedDb.select.mockImplementation(() => {
		const rows = results[index] ?? [];
		index += 1;
		const chain = {
			from: vi.fn(),
			where: vi.fn(),
			limit: vi.fn(),
		};
		chain.from.mockReturnValue(chain);
		chain.where.mockReturnValue(chain);
		chain.limit.mockResolvedValue(rows);
		return chain;
	});
}

describe("profile comment report route", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(console, "error").mockImplementation(() => {});
		mockedGetServerSession.mockResolvedValue({ user: { id: "u1" } } as never);
		mockedIsBlockedBetweenUsers.mockResolvedValue(false);
	});

	it("returns 400 for a malformed comment ID", async () => {
		const response = await POST(
			new Request("http://localhost/api/profile/comments/bad/report", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ reason: "This is spam." }),
			}),
			{ params: Promise.resolve({ commentId: "bad" }) }
		);

		expect(response.status).toBe(400);
		expect(mockedDb.select).not.toHaveBeenCalled();
	});

	it("rejects reporting a comment from a blocked author", async () => {
		queueSelects([
			{
				id: COMMENT_ID,
				authorUserId: "u2",
				profileUserId: "u3",
			},
		]);
		mockedIsBlockedBetweenUsers.mockResolvedValueOnce(true);

		const response = await POST(
			requestWithBody({ reason: "This is spam." }),
			{ params: Promise.resolve({ commentId: COMMENT_ID }) }
		);

		expect(response.status).toBe(403);
		expect(mockedDb.insert).not.toHaveBeenCalled();
	});

	it("returns 400 when the comment was already reported", async () => {
		queueSelects(
			[
				{
					id: COMMENT_ID,
					authorUserId: "u2",
					profileUserId: "u3",
				},
			],
			[{ id: "report-1" }]
		);

		const response = await POST(
			requestWithBody({ reason: "This is spam." }),
			{ params: Promise.resolve({ commentId: COMMENT_ID }) }
		);
		const payload = (await response.json()) as { message: string };

		expect(response.status).toBe(400);
		expect(payload.message).toBe("You already reported this comment.");
		expect(mockedDb.insert).not.toHaveBeenCalled();
	});
});
