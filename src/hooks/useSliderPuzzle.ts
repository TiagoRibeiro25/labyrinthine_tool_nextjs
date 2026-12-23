"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
	SLIDER_PUZZLE_ANIMATION_DURATION_MS,
	SLIDER_PUZZLE_GRID_SIZE,
} from "../constants/slider-puzzle";
import { PUZZLE_TIMER_TICK_MS, PUZZLE_TYPES } from "../constants/puzzles";
import { currentTimeMs } from "../lib/puzzles";
import {
	checkSolved,
	getSolvedState,
	isAdjacent,
	shufflePuzzle,
} from "../lib/sliderPuzzle";
import { usePuzzleChallenge } from "./usePuzzleChallenge";
import { usePuzzleScore } from "./usePuzzleScore";

export function useSliderPuzzle() {
	const [tiles, setTiles] = useState<number[]>(getSolvedState());
	const [isSolved, setIsSolved] = useState<boolean>(true);
	const [moves, setMoves] = useState<number>(0);
	const [isPlaying, setIsPlaying] = useState<boolean>(false);
	const [startTimeMs, setStartTimeMs] = useState<number | null>(null);
	const [elapsedMs, setElapsedMs] = useState<number>(0);
	const [tickMs, setTickMs] = useState<number>(() => currentTimeMs());
	const [animatingTiles, setAnimatingTiles] = useState<Set<number>>(new Set());
	const challengeIdRef = useRef<string | null>(null);
	const movesRef = useRef<number[]>([]);
	const requestIdRef = useRef<number>(0);
	const { createChallenge } = usePuzzleChallenge<number[]>(PUZZLE_TYPES.SLIDER_PUZZLE);
	const {
		bestScore,
		signedIn,
		saveState,
		loadBestScore,
		saveScore,
		markSignInRequired,
		resetSaveState,
	} = usePuzzleScore(PUZZLE_TYPES.SLIDER_PUZZLE);

	const checkSolvedCallback = useCallback(
		(currentTiles: number[]) => checkSolved(currentTiles),
		[]
	);

	// Load best score on mount
	useEffect(() => {
		const frameId = window.requestAnimationFrame(() => {
			loadBestScore().catch(() => {});
		});

		return () => {
			window.cancelAnimationFrame(frameId);
			requestIdRef.current += 1;
		};
	}, [loadBestScore]);

	// Update timer tick
	useEffect(() => {
		if (!isPlaying) {
			return;
		}

		const intervalId = window.setInterval(() => {
			setTickMs(currentTimeMs());
		}, PUZZLE_TIMER_TICK_MS);

		return () => {
			window.clearInterval(intervalId);
		};
	}, [isPlaying]);

	const handleShuffle = useCallback(() => {
		requestIdRef.current += 1;
		const requestId = requestIdRef.current;

		challengeIdRef.current = null;
		movesRef.current = [];
		setMoves(0);
		setIsSolved(false);
		setIsPlaying(false);
		setElapsedMs(0);
		resetSaveState();

		void (async () => {
			let nextTiles: number[] | null = null;
			let nextStartedAt: number | null = null;

			try {
				const challenge = await createChallenge();
				if (requestIdRef.current !== requestId) {
					return;
				}

				if (challenge) {
					challengeIdRef.current = challenge.challengeId;
					nextTiles = challenge.state;
					const parsedStart = Date.parse(challenge.startedAt);
					nextStartedAt = Number.isFinite(parsedStart) ? parsedStart : currentTimeMs();
				}
			} catch {
				if (requestIdRef.current !== requestId) {
					return;
				}
			}

			if (nextTiles === null) {
				// Guest mode or challenge failure: play locally without saving.
				challengeIdRef.current = null;
				let shuffled = shufflePuzzle();
				for (let attempt = 0; attempt < 5 && checkSolved(shuffled); attempt += 1) {
					shuffled = shufflePuzzle();
				}
				nextTiles = shuffled;
				nextStartedAt = currentTimeMs();
			}

			setTiles(nextTiles);
			setStartTimeMs(nextStartedAt);
			setTickMs(currentTimeMs());
			setIsPlaying(true);
		})();
	}, [createChallenge, resetSaveState]);

	const handleTileClick = useCallback(
		(index: number) => {
			if (!isPlaying || isSolved) return;

			const emptyIndex = tiles.indexOf(0);

			if (!isAdjacent(index, emptyIndex)) return;

			const newTiles = [...tiles];
			newTiles[emptyIndex] = newTiles[index];
			newTiles[index] = 0;

			// Add animation state for visual feedback
			setAnimatingTiles(new Set([index, emptyIndex]));
			window.setTimeout(
				() => setAnimatingTiles(new Set()),
				SLIDER_PUZZLE_ANIMATION_DURATION_MS
			);

			const nextMoves = [...movesRef.current, index];
			movesRef.current = nextMoves;
			setTiles(newTiles);
			setMoves(nextMoves.length);

			if (checkSolvedCallback(newTiles)) {
				const duration = startTimeMs ? currentTimeMs() - startTimeMs : 0;
				setIsSolved(true);
				setIsPlaying(false);
				setElapsedMs(duration);
				const challengeId = challengeIdRef.current;
				if (challengeId) {
					saveScore(challengeId, nextMoves, duration).catch(() => {});
				} else {
					markSignInRequired();
				}
			}
		},
		[
			tiles,
			isPlaying,
			isSolved,
			startTimeMs,
			checkSolvedCallback,
			saveScore,
			markSignInRequired,
		]
	);

	// Keyboard controls
	useEffect(() => {
		if (!isPlaying || isSolved) return;

		const handleKeyPress = (e: KeyboardEvent) => {
			const emptyIndex = tiles.indexOf(0);
			const row = Math.floor(emptyIndex / SLIDER_PUZZLE_GRID_SIZE);
			const col = emptyIndex % SLIDER_PUZZLE_GRID_SIZE;

			let tileToMove: number | null = null;

			switch (e.key) {
				case "ArrowUp":
					if (row < SLIDER_PUZZLE_GRID_SIZE - 1) {
						tileToMove = emptyIndex + SLIDER_PUZZLE_GRID_SIZE;
						e.preventDefault();
					}
					break;
				case "ArrowDown":
					if (row > 0) {
						tileToMove = emptyIndex - SLIDER_PUZZLE_GRID_SIZE;
						e.preventDefault();
					}
					break;
				case "ArrowLeft":
					if (col < SLIDER_PUZZLE_GRID_SIZE - 1) {
						tileToMove = emptyIndex + 1;
						e.preventDefault();
					}
					break;
				case "ArrowRight":
					if (col > 0) {
						tileToMove = emptyIndex - 1;
						e.preventDefault();
					}
					break;
			}

			if (tileToMove !== null) {
				handleTileClick(tileToMove);
			}
		};

		window.addEventListener("keydown", handleKeyPress);
		return () => window.removeEventListener("keydown", handleKeyPress);
	}, [tiles, isPlaying, isSolved, handleTileClick]);

	const visibleDurationMs =
		isPlaying && startTimeMs ? Math.max(0, tickMs - startTimeMs) : elapsedMs;

	return {
		tiles,
		isSolved,
		moves,
		isPlaying,
		animatingTiles,
		bestScore,
		signedIn,
		saveState,
		visibleDurationMs,
		elapsedMs,
		handleTileClick,
		handleShuffle,
	};
}
