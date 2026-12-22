import { describe, expect, test } from "bun:test";
import { orderedBoard } from "./board";
import {
	DEFAULT_PATTERN,
	PATTERNS,
	PATTERN_LABELS,
	patternHelp,
	describeRules,
	goalOf,
	isPattern,
	isWin,
	litFor,
	patternCells,
	progressLabel,
	progressOf
} from "./patterns";

const cells = (p: Parameters<typeof patternCells>[0], size: 5 | 7) => [...(patternCells(p, size) ?? [])];

describe("patterns", () => {
	test("knows its patterns", () => {
		expect(PATTERNS).toEqual(["lines", "frame", "x", "plus", "t", "l"]);
		expect(isPattern("x")).toBe(true);
		expect(isPattern("blackout")).toBe(false);
	});

	test("5x5 shapes", () => {
		expect(patternCells("lines", 5)).toBeNull();
		expect(cells("x", 5)).toEqual([0, 4, 6, 8, 12, 16, 18, 20, 24]);
		expect(cells("plus", 5)).toEqual([2, 7, 10, 11, 12, 13, 14, 17, 22]);
		expect(cells("t", 5)).toEqual([0, 1, 2, 3, 4, 7, 12, 17, 22]);
		expect(cells("l", 5)).toEqual([0, 5, 10, 15, 20, 21, 22, 23, 24]);
		expect(cells("frame", 5)).toHaveLength(16);
		expect(cells("frame", 5)).not.toContain(12);
	});

	test("7x7 shapes", () => {
		expect(cells("x", 7)).toHaveLength(13);
		expect(cells("plus", 7)).toHaveLength(13);
		expect(cells("plus", 7)).toContain(24);
		expect(cells("t", 7)).toHaveLength(13);
		expect(cells("l", 7)).toHaveLength(13);
		expect(cells("frame", 7)).toHaveLength(24);
		expect(cells("t", 7)).toContain(24); // middle of the board is in the T's stem
	});

	test("goal is the lines to win for lines, the shape size otherwise", () => {
		expect(goalOf("lines", 5)).toBe(5);
		expect(goalOf("lines", 7)).toBe(7);
		expect(goalOf("x", 5)).toBe(9);
		expect(goalOf("frame", 7)).toBe(24);
	});

	test("progress and wins on an ordered board", () => {
		const board = orderedBoard();
		const diag = new Set([1, 7, 13, 19, 25, 5, 9, 17]);
		expect(progressOf(board, diag, "x")).toEqual({ done: 8, goal: 9 });
		expect(isWin(board, diag, "x")).toBe(false);
		diag.add(21);
		expect(isWin(board, diag, "x")).toBe(true);
		// the same calls are two lines in lines mode
		expect(progressOf(board, diag, "lines")).toEqual({ done: 2, goal: 5 });
		expect(isWin(board, new Set([1, 2, 3, 4, 5]), "t")).toBe(false);
	});

	test("letters light in proportion and only all light on a win", () => {
		expect(litFor(0, "x", 5)).toBe(0);
		expect(litFor(8, "x", 5)).toBe(4);
		expect(litFor(9, "x", 5)).toBe(5);
		expect(litFor(3, "lines", 5)).toBe(3);
		expect(litFor(23, "frame", 7)).toBe(6);
		expect(litFor(24, "frame", 7)).toBe(7);
	});

	test("classic is the default and needs N lines on an N×N board", () => {
		expect(DEFAULT_PATTERN).toBe("lines");
		expect(PATTERN_LABELS.lines).toBe("Classic");
		expect(goalOf(DEFAULT_PATTERN, 5)).toBe(5);
		expect(goalOf(DEFAULT_PATTERN, 7)).toBe(7);
		expect(patternHelp("lines", 5)).toContain("5 lines");
		expect(patternHelp("lines", 7)).toContain("7 lines");
	});

	test("labels", () => {
		expect(progressLabel(1, "lines")).toBe("1 line");
		expect(progressLabel(6, "x")).toBe("6 cells");
		expect(describeRules(7, "frame")).toBe("7×7 · Frame");
	});
});
