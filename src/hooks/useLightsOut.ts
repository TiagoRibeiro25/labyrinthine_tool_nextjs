"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
	LIGHTS_OUT_ANIMATION_DURATION_MS,
	LIGHTS_OUT_GRID_SIZE,
} from "../constants/lights-out";
import { PUZZLE_TIMER_TICK_MS, PUZZLE_TYPES } from "../constants/puzzles";
import { generateBoard, isSolved, toggleCells } from "../lib/lightsOut";
import { currentTimeMs } from "../lib/puzzles";
import { usePuzzleChallenge } from "./usePuzzleChallenge";
import { usePuzzleScore } from "./usePuzzleScore";

export function useLightsOut() {
	const [board, setBoard] = useState<boolean[]>(() => generateBoard());
	const [isWon, setIsWon] = useState<boolean>(false);
	const [moves, setMoves] = useState<number>(0);
	const [startTimeMs, setStartTimeMs] = useState<number>(() => currentTimeMs());
	const [elapsedMs, setElapsedMs] = useState<number>(0);
	const [tickMs, setTickMs] = useState<number>(() => currentTimeMs());
	const [animatingCells, setAnimatingCells] = useState<Set<number>>(new Set());
	const [challengeReady, setChallengeReady] = useState<boolean>(false);
	const challengeIdRef = useRef<string | null>(null);
	const movesRef = useRef<number[]>([]);
	const requestIdRef = useRef<number>(0);
	const { createChallenge } = usePuzzleChallenge<boolean[]>(PUZZLE_TYPES.LIGHTS_OUT);
	const {
		bestScore,
		signedIn,
		saveState,
		loadBestScore,
		saveScore,
		markSignInRequired,
		resetSaveState,
	} = usePuzzleScore(PUZZLE_TYPES.LIGHTS_OUT);

	const startChallenge = useCallback(async () => {
		requestIdRef.current += 1;
		const requestId = requestIdRef.current;

		setChallengeReady(false);
		challengeIdRef.current = null;
		movesRef.current = [];
		setMoves(0);
		setIsWon(false);
		setElapsedMs(0);
		resetSaveState();

		try {
			const challenge = await createChallenge();
			if (requestIdRef.current !== requestId) {
				return;
			}

			if (challenge) {
				challengeIdRef.current = challenge.challengeId;
				setBoard(challenge.state);
				const parsedStart = Date.parse(challenge.startedAt);
				const startedAt = Number.isFinite(parsedStart) ? parsedStart : currentTimeMs();
				setStartTimeMs(startedAt);
				setTickMs(currentTimeMs());
				setChallengeReady(true);
				return;
			}
		} catch {
			if (requestIdRef.current !== requestId) {
				return;
			}
		}

		// Guest mode or challenge request failure: play locally without saving.
		challengeIdRef.current = null;
		setBoard(generateBoard());
		setStartTimeMs(currentTimeMs());
		setTickMs(currentTimeMs());
		setChallengeReady(true);
	}, [createChallenge, resetSaveState]);

	// Load best score and start the first challenge on mount.
	useEffect(() => {
		const frameId = window.requestAnimationFrame(() => {
			loadBestScore().catch(() => {});
			void startChallenge();
		});

		return () => {
			window.cancelAnimationFrame(frameId);
			requestIdRef.current += 1;
		};
	}, [loadBestScore, startChallenge]);

	// Update timer tick
	useEffect(() => {
		if (isWon) {
			return;
		}

		const intervalId = window.setInterval(() => {
			setTickMs(currentTimeMs());
		}, PUZZLE_TIMER_TICK_MS);

		return () => {
			window.clearInterval(intervalId);
		};
	}, [isWon]);

	const startNewGame = useCallback(() => {
		void startChallenge();
	}, [startChallenge]);

	const handleCellClick = useCallback(
		(index: number) => {
			if (isWon || !challengeReady) return;

			const newBoard = toggleCells(board, index);
			setBoard(newBoard);
			const nextMoves = [...movesRef.current, index];
			movesRef.current = nextMoves;
			setMoves(nextMoves.length);

			// Add animation for affected cells
			const row = Math.floor(index / LIGHTS_OUT_GRID_SIZE);
			const col = index % LIGHTS_OUT_GRID_SIZE;
			const affectedIndices = new Set<number>([index]);

			if (row > 0) {
				affectedIndices.add((row - 1) * LIGHTS_OUT_GRID_SIZE + col);
			}
			if (row < LIGHTS_OUT_GRID_SIZE - 1) {
				affectedIndices.add((row + 1) * LIGHTS_OUT_GRID_SIZE + col);
			}
			if (col > 0) {
				affectedIndices.add(row * LIGHTS_OUT_GRID_SIZE + (col - 1));
			}
			if (col < LIGHTS_OUT_GRID_SIZE - 1) {
				affectedIndices.add(row * LIGHTS_OUT_GRID_SIZE + (col + 1));
			}

			setAnimatingCells(affectedIndices);
			window.setTimeout(
				() => setAnimatingCells(new Set()),
				LIGHTS_OUT_ANIMATION_DURATION_MS
			);

			// Check win condition (all lights are ON)
			if (isSolved(newBoard)) {
				const duration = currentTimeMs() - startTimeMs;
				setIsWon(true);
				setElapsedMs(duration);
				const challengeId = challengeIdRef.current;
				if (challengeId) {
					saveScore(challengeId, nextMoves, duration).catch(() => {});
				} else {
					markSignInRequired();
				}
			}
		},
		[board, challengeReady, isWon, startTimeMs, saveScore, markSignInRequired]
	);

	const visibleDurationMs = isWon ? elapsedMs : Math.max(0, tickMs - startTimeMs);

	return {
		board,
		isWon,
		moves,
		animatingCells,
		bestScore,
		signedIn,
		saveState,
		visibleDurationMs,
		elapsedMs,
		handleCellClick,
		startNewGame,
	};
}
