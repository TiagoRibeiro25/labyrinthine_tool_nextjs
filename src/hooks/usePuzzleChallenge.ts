"use client";

import { useCallback } from "react";
import {
	PUZZLE_CHALLENGE_API_PATH,
	type PuzzleType,
} from "../constants/puzzles";

export interface PuzzleChallenge<TState> {
	challengeId: string;
	puzzleType: PuzzleType;
	state: TState;
	startedAt: string;
	expiresAt: string;
}

/**
 * Requests a server-issued puzzle challenge. Returns null when the visitor is
 * not signed in so the puzzles can still be played in local guest mode.
 */
export function usePuzzleChallenge<TState>(puzzleType: PuzzleType) {
	const createChallenge = useCallback(async (): Promise<PuzzleChallenge<TState> | null> => {
		const response = await fetch(PUZZLE_CHALLENGE_API_PATH, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ puzzleType }),
		});

		if (response.status === 401) {
			return null;
		}

		if (!response.ok) {
			let message = "Could not start a new puzzle.";
			try {
				const payload = (await response.json()) as { message?: string };
				if (payload.message) message = payload.message;
			} catch {
				// Ignore malformed error responses.
			}
			throw new Error(message);
		}

		return (await response.json()) as PuzzleChallenge<TState>;
	}, [puzzleType]);

	return { createChallenge };
}
