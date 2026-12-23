import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../db", () => ({
	db: {},
}));

import { REALTIME_TOPICS } from "../constants/realtime";
import {
	emitRealtimeHint,
	runWithDeferredRealtimeHints,
	subscribeRealtimeHints,
	type RealtimeHint,
} from "./realtime";

describe("realtime hint deferral", () => {
	let hints: RealtimeHint[] = [];
	let unsubscribe: (() => void) | undefined;

	beforeEach(() => {
		hints = [];
		unsubscribe?.();
		unsubscribe = subscribeRealtimeHints((hint) => hints.push(hint));
	});

	it("publishes hints only after the transaction commits", async () => {
		let releaseTransaction: (() => void) | undefined;
		const transactionGate = new Promise<void>((resolve) => {
			releaseTransaction = resolve;
		});

		const operation = runWithDeferredRealtimeHints(async () => {
			emitRealtimeHint({
				topic: REALTIME_TOPICS.NOTIFICATIONS,
				userIds: ["u1"],
			});
			expect(hints).toEqual([]);
			await transactionGate;
			return "committed";
		});

		releaseTransaction?.();
		await expect(operation).resolves.toBe("committed");
		expect(hints).toEqual([
			{ topic: REALTIME_TOPICS.NOTIFICATIONS, userIds: ["u1"] },
		]);
	});

	it("does not publish deferred hints when the transaction fails", async () => {
		await expect(
			runWithDeferredRealtimeHints(async () => {
				emitRealtimeHint({
					topic: REALTIME_TOPICS.ACTIVITY,
					userIds: ["u1"],
				});
				throw new Error("rollback");
			})
		).rejects.toThrow("rollback");

		expect(hints).toEqual([]);
	});

	it("publishes hints immediately outside a transaction", () => {
		emitRealtimeHint({
			topic: REALTIME_TOPICS.NOTIFICATIONS,
			userIds: ["u2"],
		});

		expect(hints).toEqual([
			{ topic: REALTIME_TOPICS.NOTIFICATIONS, userIds: ["u2"] },
		]);
	});
});
