import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-auth", () => ({
	getServerSession: vi.fn(),
}));

vi.mock("../../../db", () => ({
	db: {
		select: vi.fn(),
		insert: vi.fn(),
		delete: vi.fn(),
		transaction: vi.fn(),
	},
}));

import { getServerSession } from "next-auth";
import { db } from "../../../db";
import { GET, POST } from "./route";

const mockedGetServerSession = vi.mocked(getServerSession);
const mockedDb = db as unknown as {
	select: ReturnType<typeof vi.fn>;
	insert: ReturnType<typeof vi.fn>;
	delete: ReturnType<typeof vi.fn>;
	transaction: ReturnType<typeof vi.fn>;
};

function requestWithBody(body: unknown) {
	return new Request("http://localhost/api/blocks", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

function selectChain() {
	const chain = {
		from: vi.fn(),
		innerJoin: vi.fn(),
		where: vi.fn(),
		limit: vi.fn(),
	};
	chain.from.mockReturnValue(chain);
	chain.innerJoin.mockReturnValue(chain);
	chain.where.mockReturnValue(chain);
	return chain;
}

describe("blocks route", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(console, "error").mockImplementation(() => {});
		mockedGetServerSession.mockResolvedValue({ user: { id: "u1" } } as never);
		mockedDb.transaction.mockImplementation(async (callback) =>
			callback(mockedDb)
		);
	});

	it("returns 401 for unauthenticated GET", async () => {
		mockedGetServerSession.mockResolvedValue(null);

		const response = await GET();

		expect(response.status).toBe(401);
		expect(mockedDb.select).not.toHaveBeenCalled();
	});

	it("lists blocked users for the current user", async () => {
		const chain = selectChain();
		chain.where.mockResolvedValue([
			{ id: "b1", userId: "u2", username: "blocked" },
		]);
		mockedDb.select.mockReturnValue(chain);

		const response = await GET();
		const payload = (await response.json()) as {
			data: Array<{ userId: string }>;
		};

		expect(response.status).toBe(200);
		expect(payload.data).toHaveLength(1);
		expect(payload.data[0]?.userId).toBe("u2");
	});

	it("blocks a user, removes friend requests, and runs in a transaction", async () => {
		const selectChainInstance = selectChain();
		selectChainInstance.limit.mockResolvedValue([{ id: "u2" }]);
		mockedDb.select.mockReturnValue(selectChainInstance);

		const onConflictDoNothing = vi.fn().mockResolvedValue(undefined);
		const insertValues = vi.fn().mockReturnValue({ onConflictDoNothing });
		mockedDb.insert.mockReturnValue({ values: insertValues });

		const deleteWhere = vi.fn().mockResolvedValue(undefined);
		mockedDb.delete.mockReturnValue({ where: deleteWhere });

		const response = await POST(
			requestWithBody({ action: "block", username: "target" })
		);

		expect(response.status).toBe(200);
		expect(mockedDb.transaction).toHaveBeenCalledTimes(1);
		expect(insertValues).toHaveBeenCalledWith({
			blockerUserId: "u1",
			blockedUserId: "u2",
		});
		expect(onConflictDoNothing).toHaveBeenCalledTimes(1);
		expect(mockedDb.delete).toHaveBeenCalledTimes(1);
		expect(deleteWhere).toHaveBeenCalledTimes(1);
	});

	it("unblocks a user", async () => {
		const selectChainInstance = selectChain();
		selectChainInstance.limit.mockResolvedValue([{ id: "u2" }]);
		mockedDb.select.mockReturnValue(selectChainInstance);

		const deleteWhere = vi.fn().mockResolvedValue(undefined);
		mockedDb.delete.mockReturnValue({ where: deleteWhere });

		const response = await POST(
			requestWithBody({ action: "unblock", username: "target" })
		);

		expect(response.status).toBe(200);
		expect(mockedDb.delete).toHaveBeenCalledTimes(1);
		expect(mockedDb.transaction).not.toHaveBeenCalled();
	});

	it("rejects blocking yourself", async () => {
		const selectChainInstance = selectChain();
		selectChainInstance.limit.mockResolvedValue([{ id: "u1" }]);
		mockedDb.select.mockReturnValue(selectChainInstance);

		const response = await POST(
			requestWithBody({ action: "block", username: "me" })
		);

		expect(response.status).toBe(400);
		expect(mockedDb.insert).not.toHaveBeenCalled();
	});

	it("returns 404 when the target user does not exist", async () => {
		const selectChainInstance = selectChain();
		selectChainInstance.limit.mockResolvedValue([]);
		mockedDb.select.mockReturnValue(selectChainInstance);

		const response = await POST(
			requestWithBody({ action: "block", username: "missing" })
		);

		expect(response.status).toBe(404);
	});

	it("returns 400 for invalid block payloads", async () => {
		const response = await POST(
			requestWithBody({ action: "ban", username: "target" })
		);

		expect(response.status).toBe(400);
		expect(mockedDb.select).not.toHaveBeenCalled();
	});
});
