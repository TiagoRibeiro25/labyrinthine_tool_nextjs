import { LIGHTS_OUT_NUM_CELLS } from "../constants/lights-out";
import { SLIDER_PUZZLE_NUM_TILES } from "../constants/slider-puzzle";
import { PUZZLE_TYPES, type PuzzleType } from "../constants/puzzles";
import { generateBoard, isSolved, toggleCells } from "./lightsOut";
import { checkSolved, isAdjacent, shufflePuzzle } from "./sliderPuzzle";

export type PuzzleChallengeState = boolean[] | number[];

export type ReplayResult =
	| { valid: false }
	| { valid: true; solved: boolean };

export function generateChallengeState(puzzleType: PuzzleType): PuzzleChallengeState {
	if (puzzleType === PUZZLE_TYPES.LIGHTS_OUT) {
		return generateBoard();
	}

	let shuffled = shufflePuzzle(120);
	for (let attempt = 0; attempt < 10 && checkSolved(shuffled); attempt += 1) {
		shuffled = shufflePuzzle(120);
	}
	return shuffled;
}

export function serializeChallengeState(state: PuzzleChallengeState): string {
	return JSON.stringify(state);
}

export function parseChallengeState(
	puzzleType: string,
	rawState: string
): PuzzleChallengeState | null {
	let parsed: unknown;
	try {
		parsed = JSON.parse(rawState);
	} catch {
		return null;
	}

	if (!Array.isArray(parsed)) {
		return null;
	}

	if (puzzleType === PUZZLE_TYPES.LIGHTS_OUT) {
		if (
			parsed.length !== LIGHTS_OUT_NUM_CELLS ||
			parsed.some((cell) => typeof cell !== "boolean")
		) {
			return null;
		}
		return parsed as boolean[];
	}

	if (puzzleType === PUZZLE_TYPES.SLIDER_PUZZLE) {
		if (
			parsed.length !== SLIDER_PUZZLE_NUM_TILES ||
			parsed.some((tile) => !Number.isInteger(tile) || tile < 0 || tile > 8) ||
			new Set(parsed).size !== SLIDER_PUZZLE_NUM_TILES
		) {
			return null;
		}
		return parsed as number[];
	}

	return null;
}

export function replayPuzzleMoves(
	puzzleType: string,
	initialState: PuzzleChallengeState,
	moves: number[]
): ReplayResult {
	if (puzzleType === PUZZLE_TYPES.LIGHTS_OUT) {
		if (!Array.isArray(initialState) || initialState.length !== LIGHTS_OUT_NUM_CELLS) {
			return { valid: false };
		}

		let board = [...(initialState as boolean[])];
		for (const move of moves) {
			if (!Number.isInteger(move) || move < 0 || move >= LIGHTS_OUT_NUM_CELLS) {
				return { valid: false };
			}
			board = toggleCells(board, move);
		}

		return { valid: true, solved: isSolved(board) };
	}

	if (puzzleType === PUZZLE_TYPES.SLIDER_PUZZLE) {
		if (!Array.isArray(initialState) || initialState.length !== SLIDER_PUZZLE_NUM_TILES) {
			return { valid: false };
		}

		const tiles = [...(initialState as number[])];
		let emptyIndex = tiles.indexOf(0);
		if (emptyIndex === -1) {
			return { valid: false };
		}

		for (const move of moves) {
			if (
				!Number.isInteger(move) ||
				move < 0 ||
				move >= SLIDER_PUZZLE_NUM_TILES ||
				move === emptyIndex ||
				!isAdjacent(move, emptyIndex)
			) {
				return { valid: false };
			}

			tiles[emptyIndex] = tiles[move];
			tiles[move] = 0;
			emptyIndex = move;
		}

		return { valid: true, solved: checkSolved(tiles) };
	}

	return { valid: false };
}
