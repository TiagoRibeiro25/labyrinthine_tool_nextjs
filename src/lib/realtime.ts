import { AsyncLocalStorage } from "node:async_hooks";
import { EventEmitter } from "node:events";
import { REALTIME_HINT_EVENT, REALTIME_TOPICS, type RealtimeTopic } from "../constants/realtime";
import { db } from "../db";

export interface RealtimeHint {
	topic: RealtimeTopic;
	userIds?: string[];
}

const REALTIME_PG_CHANNEL = "labyrinthine_realtime_hints";

interface RealtimePgClient {
	notify(channel: string, payload: string): unknown;
	listen(
		channel: string,
		onnotify: (value: string) => void,
		onlisten?: () => void,
		onerror?: (error: Error) => void
	): unknown;
}

function getRealtimePgClient(): RealtimePgClient | null {
	const client = (db as unknown as { $client?: Partial<RealtimePgClient> }).$client;
	if (
		!client ||
		typeof client.notify !== "function" ||
		typeof client.listen !== "function"
	) {
		return null;
	}

	return client as RealtimePgClient;
}

declare global {
	var __labyrinthRealtimeEmitter: EventEmitter | undefined;
	var __labyrinthRealtimeInstanceId: string | undefined;
	var __labyrinthRealtimeListenerPromise: Promise<void> | null | undefined;
}

const realtimeEmitter = globalThis.__labyrinthRealtimeEmitter ?? new EventEmitter();
const deferredRealtimeHints = new AsyncLocalStorage<RealtimeHint[]>();

if (!globalThis.__labyrinthRealtimeEmitter) {
	realtimeEmitter.setMaxListeners(0);
	globalThis.__labyrinthRealtimeEmitter = realtimeEmitter;
}

const instanceId =
	globalThis.__labyrinthRealtimeInstanceId ?? crypto.randomUUID();
globalThis.__labyrinthRealtimeInstanceId = instanceId;

function emitLocalRealtimeHint(hint: RealtimeHint) {
	realtimeEmitter.emit(REALTIME_HINT_EVENT, hint);
}

function isValidRealtimeHint(value: unknown): value is RealtimeHint {
	if (!value || typeof value !== "object") {
		return false;
	}

	const hint = value as { topic?: unknown; userIds?: unknown };
	if (
		hint.topic !== REALTIME_TOPICS.NOTIFICATIONS &&
		hint.topic !== REALTIME_TOPICS.ACTIVITY
	) {
		return false;
	}

	if (hint.userIds !== undefined) {
		if (
			!Array.isArray(hint.userIds) ||
			hint.userIds.some((userId) => typeof userId !== "string")
		) {
			return false;
		}
	}

	return true;
}

function ensureRealtimeListener() {
	if (typeof window !== "undefined") {
		return;
	}

	if (globalThis.__labyrinthRealtimeListenerPromise) {
		return;
	}

	const pgClient = getRealtimePgClient();
	if (!pgClient) {
		return;
	}

	try {
		globalThis.__labyrinthRealtimeListenerPromise = Promise.resolve(
			pgClient.listen(
				REALTIME_PG_CHANNEL,
				(payload) => {
					try {
						const parsed = JSON.parse(payload) as {
							instanceId?: unknown;
							hint?: unknown;
						};

						// Ignore our own notifications; they were already emitted locally.
						if (
							typeof parsed.instanceId === "string" &&
							parsed.instanceId === instanceId
						) {
							return;
						}

						if (isValidRealtimeHint(parsed.hint)) {
							emitLocalRealtimeHint(parsed.hint);
						}
					} catch {
						// Ignore malformed cross-instance notifications.
					}
				},
				undefined,
				(error) => {
					console.error("Realtime Postgres listener error:", error);
				}
			)
		)
			.then(() => undefined)
			.catch((error) => {
				globalThis.__labyrinthRealtimeListenerPromise = null;
				console.error("Failed to start realtime Postgres listener:", error);
			});
	} catch (error) {
		globalThis.__labyrinthRealtimeListenerPromise = null;
		console.error("Failed to start realtime Postgres listener:", error);
	}
}

function publishRealtimeHint(hint: RealtimeHint) {
	emitLocalRealtimeHint(hint);

	const pgClient = typeof window === "undefined" ? getRealtimePgClient() : null;
	if (pgClient) {
		void Promise.resolve(
			pgClient.notify(REALTIME_PG_CHANNEL, JSON.stringify({ instanceId, hint }))
		).catch((error) => {
			console.error("Failed to publish realtime hint:", error);
		});
	}
}

export function emitRealtimeHint(hint: RealtimeHint) {
	const deferredQueue = deferredRealtimeHints.getStore();
	if (deferredQueue) {
		deferredQueue.push(hint);
		return;
	}

	publishRealtimeHint(hint);
}

/**
 * Defers realtime hints emitted during a database transaction until it commits,
 * so subscribers do not refetch before the new rows are visible.
 */
export async function runWithDeferredRealtimeHints<T>(
	operation: () => Promise<T>
): Promise<T> {
	const queue: RealtimeHint[] = [];
	const result = await deferredRealtimeHints.run(queue, operation);

	for (const hint of queue) {
		publishRealtimeHint(hint);
	}

	return result;
}

export function subscribeRealtimeHints(listener: (hint: RealtimeHint) => void) {
	ensureRealtimeListener();
	realtimeEmitter.on(REALTIME_HINT_EVENT, listener);

	return () => {
		realtimeEmitter.off(REALTIME_HINT_EVENT, listener);
	};
}
