import { describe, expect, it } from "vitest";
import { PUZZLE_TYPES } from "../constants/puzzles";
import { generateBoard, isSolved, toggleCells } from "./lightsOut";
import {
	parseChallengeState,
	replayPuzzleMoves,
} from "./puzzle-challenges";

describe("puzzle challenge helpers", () => {
	it("rejects malformed serialized states", () => {
		expect(parseChallengeState(PUZZLE_TYPES.LIGHTS_OUT, "not-json")).toBeNull();
		expect(
			parseChallengeState(PUZZLE_TYPES.LIGHTS_OUT, JSON.stringify([true]))
		).toBeNull();
		expect(
			parseChallengeState(
				PUZZLE_TYPES.SLIDER_PUZZLE,
				JSON.stringify([0, 0, 1, 2, 3, 4, 5, 6, 7])
			)
		).toBeNull();
	});

	it("replays lights-out moves and detects a solved board", () => {
		const solved = Array(9).fill(true) as boolean[];
		const initial = toggleCells(solved, 0);

		expect(
			replayPuzzleMoves(PUZZLE_TYPES.LIGHTS_OUT, initial, [0])
		).toEqual({ valid: true, solved: true });
		expect(
			replayPuzzleMoves(PUZZLE_TYPES.LIGHTS_OUT, initial, [0, 1])
		).toEqual({ valid: true, solved: false });
		expect(
			replayPuzzleMoves(PUZZLE_TYPES.LIGHTS_OUT, initial, [99])
		).toEqual({ valid: false });
	});

	it("rejects non-adjacent slider moves but accepts solving moves", () => {
		const initialState = [1, 2, 3, 4, 5, 6, 7, 0, 8];

		expect(
			replayPuzzleMoves(PUZZLE_TYPES.SLIDER_PUZZLE, initialState, [0])
		).toEqual({ valid: false });
		expect(
			replayPuzzleMoves(PUZZLE_TYPES.SLIDER_PUZZLE, initialState, [8])
		).toEqual({ valid: true, solved: true });
	});

	it("keeps generated lights-out boards valid", () => {
		const board = generateBoard();
		expect(board).toHaveLength(9);
		expect(typeof isSolved(board)).toBe("boolean");
	});
});
