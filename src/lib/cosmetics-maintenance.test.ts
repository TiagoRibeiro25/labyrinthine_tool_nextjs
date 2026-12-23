import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../db", () => ({
	db: {
		delete: vi.fn(),
	},
}));

import { db } from "../db";
import { allCosmetics } from "./cosmetics";
import { pruneInvalidUserCosmetics } from "./cosmetics-maintenance";

const mockedDb = db as unknown as {
	delete: ReturnType<typeof vi.fn>;
};

describe("pruneInvalidUserCosmetics", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("deletes stored unlocks against the current runtime catalogue", async () => {
		const where = vi.fn().mockResolvedValue(undefined);
		mockedDb.delete.mockReturnValue({ where });

		await pruneInvalidUserCosmetics();

		expect(allCosmetics.length).toBeGreaterThan(0);
		expect(mockedDb.delete).toHaveBeenCalledTimes(1);
		expect(where).toHaveBeenCalledTimes(1);
	});

	it("does not delete rows when the catalogue is empty", async () => {
		await pruneInvalidUserCosmetics(mockedDb as never, []);

		expect(mockedDb.delete).not.toHaveBeenCalled();
	});
});
