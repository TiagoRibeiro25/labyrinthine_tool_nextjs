import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-auth", () => ({
	getServerSession: vi.fn(),
}));

vi.mock("../../../../../db", () => ({
	db: {
		select: vi.fn(),
		update: vi.fn(),
		delete: vi.fn(),
		insert: vi.fn(),
	},
}));

vi.mock("../../../../../lib/blocks", () => ({
	isBlockedBetweenUsers: vi.fn(),
}));

import { getServerSession } from "next-auth";
import { db } from "../../../../../db";
import { isBlockedBetweenUsers } from "../../../../../lib/blocks";
import { PATCH } from "./route";

const mockedGetServerSession = vi.mocked(getServerSession);
const mockedIsBlockedBetweenUsers = vi.mocked(isBlockedBetweenUsers);
const mockedDb = db as unknown as {
	select: ReturnType<typeof vi.fn>;
	update: ReturnType<typeof vi.fn>;
	delete: ReturnType<typeof vi.fn>;
	insert: ReturnType<typeof vi.fn>;
};

const COMMENT_ID = "22222222-2222-4222-8222-222222222222";

function requestWithBody(body: unknown) {
	return new Request(`http://localhost/api/profile/comments/${COMMENT_ID}`, {
		method: "PATCH",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

function selectComment(rows: unknown[]) {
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

describe("profile comment mutation route", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(console, "error").mockImplementation(() => {});
		mockedGetServerSession.mockResolvedValue({ user: { id: "u1" } } as never);
		mockedIsBlockedBetweenUsers.mockResolvedValue(false);
	});

	it("returns 400 for a malformed comment ID without querying the database", async () => {
		const response = await PATCH(requestWithBody({ action: "delete" }), {
			params: Promise.resolve({ commentId: "not-a-uuid" }),
		});

		expect(response.status).toBe(400);
		expect(mockedDb.select).not.toHaveBeenCalled();
	});

	it("rejects blocked users interacting with a comment", async () => {
		mockedDb.select.mockReturnValue(
			selectComment([
				{
					id: COMMENT_ID,
					authorUserId: "u2",
					profileUserId: "u3",
					isPinned: false,
				},
			])
		);
		mockedIsBlockedBetweenUsers.mockResolvedValueOnce(true);

		const response = await PATCH(
			requestWithBody({ action: "like" }),
			{ params: Promise.resolve({ commentId: COMMENT_ID }) }
		);

		expect(response.status).toBe(403);
		expect(mockedDb.insert).not.toHaveBeenCalled();
	});

	it("pins a comment and unpins existing pinned comments", async () => {
		mockedDb.select.mockReturnValue(
			selectComment([
				{
					id: COMMENT_ID,
					authorUserId: "u2",
					profileUserId: "u1",
					isPinned: false,
				},
			])
		);
		const updateWhere = vi.fn().mockResolvedValue(undefined);
		const set = vi.fn().mockReturnValue({ where: updateWhere });
		mockedDb.update.mockReturnValue({ set });

		const response = await PATCH(
			requestWithBody({ action: "pin" }),
			{ params: Promise.resolve({ commentId: COMMENT_ID }) }
		);

		expect(response.status).toBe(200);
		expect(mockedDb.update).toHaveBeenCalledTimes(2);
		expect(updateWhere).toHaveBeenCalledTimes(2);
	});
});
