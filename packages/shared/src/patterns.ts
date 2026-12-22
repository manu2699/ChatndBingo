import { DEFAULT_BOARD_SIZE, countLines, sizeOfBoard, specFor, type Board, type BoardSize } from "./board";

/**
 * How a game is won.
 * - lines ("Classic", the default): complete N lines (rows, columns, diagonals) on an N×N board.
 * - frame: cover the whole outer edge (top and bottom rows, left and right columns).
 * - x: both diagonals.
 * - plus: the middle row plus the middle column.
 * - t: the top row plus the middle column.
 * - l: the left column plus the bottom row.
 */
export const PATTERNS = ["lines", "frame", "x", "plus", "t", "l"] as const;
export type Pattern = (typeof PATTERNS)[number];
export const DEFAULT_PATTERN: Pattern = "lines";

export const isPattern = (p: unknown): p is Pattern => PATTERNS.includes(p as Pattern);

export const PATTERN_LABELS: Record<Pattern, string> = {
	lines: "Classic",
	frame: "Frame",
	x: "X",
	plus: "Plus",
	t: "T",
	l: "L"
};

/** One-line explanation for the pickers. */
export const patternHelp = (pattern: Pattern, size: BoardSize = DEFAULT_BOARD_SIZE): string => {
	switch (pattern) {
		case "lines":
			return `Classic: complete ${specFor(size).linesToWin} lines (rows, columns or diagonals) on a ${size}×${size} board.`;
		case "frame":
			return "Cover the whole outer edge of the board.";
		case "x":
			return "Cover both diagonals.";
		case "plus":
			return "Cover the middle row and the middle column.";
		case "t":
			return "Cover the top row and the middle column.";
		case "l":
			return "Cover the left column and the bottom row.";
	}
};

const shapeCells = (pattern: Exclude<Pattern, "lines">, n: number): number[] => {
	const out = new Set<number>();
	const mid = (n - 1) / 2;
	for (let r = 0; r < n; r++) {
		for (let c = 0; c < n; c++) {
			let hit: boolean;
			switch (pattern) {
				case "frame":
					hit = r === 0 || r === n - 1 || c === 0 || c === n - 1;
					break;
				case "x":
					hit = r === c || r + c === n - 1;
					break;
				case "plus":
					hit = r === mid || c === mid;
					break;
				case "t":
					hit = r === 0 || c === mid;
					break;
				case "l":
					hit = c === 0 || r === n - 1;
					break;
			}
			if (hit) out.add(r * n + c);
		}
	}
	return [...out].sort((a, b) => a - b);
};

const SHAPES = new Map<string, readonly number[]>();

/** Cell indexes a shape pattern must cover, or null for the lines pattern. */
export const patternCells = (pattern: Pattern, size: BoardSize = DEFAULT_BOARD_SIZE): readonly number[] | null => {
	if (pattern === "lines") return null;
	const key = `${pattern}${size}`;
	let cells = SHAPES.get(key);
	if (!cells) SHAPES.set(key, (cells = shapeCells(pattern, size)));
	return cells;
};

/** How far along a board is: lines completed (lines) or shape cells covered (shapes), against the goal. */
export const progressOf = (
	board: Board,
	called: ReadonlySet<number>,
	pattern: Pattern = DEFAULT_PATTERN
): { done: number; goal: number } => {
	const size = sizeOfBoard(board) ?? DEFAULT_BOARD_SIZE;
	const cells = patternCells(pattern, size);
	if (!cells) return { done: countLines(board, called), goal: specFor(size).linesToWin };
	return { done: cells.filter((i) => called.has(board[i] as number)).length, goal: cells.length };
};

export const goalOf = (pattern: Pattern, size: BoardSize = DEFAULT_BOARD_SIZE): number =>
	patternCells(pattern, size)?.length ?? specFor(size).linesToWin;

export const isWin = (board: Board, called: ReadonlySet<number>, pattern: Pattern = DEFAULT_PATTERN): boolean => {
	const { done, goal } = progressOf(board, called, pattern);
	return done >= goal;
};

/** How many of the letters light up for this much progress. All of them only on a win. */
export const litFor = (done: number, pattern: Pattern, size: BoardSize = DEFAULT_BOARD_SIZE): number => {
	const letters = specFor(size).letters.length;
	const goal = goalOf(pattern, size);
	return Math.min(letters, Math.floor((Math.max(0, done) * letters) / goal));
};

/** "5 lines", "1 line", "9 cells", "1 cell". */
export const progressLabel = (n: number, pattern: Pattern): string => {
	const unit = pattern === "lines" ? "line" : "cell";
	return `${n} ${unit}${n === 1 ? "" : "s"}`;
};

/** What a win is called: "BINGO", or "BINGO (X shape)" for shape patterns. */
export const winName = (size: BoardSize, pattern: Pattern): string => {
	const word = specFor(size).letters.join("");
	return pattern === "lines" ? word : `${word} (${PATTERN_LABELS[pattern]} shape)`;
};

/** "5×5 · Lines", "7×7 · X". */
export const describeRules = (size: BoardSize, pattern: Pattern): string =>
	`${size}×${size} · ${PATTERN_LABELS[pattern]}`;

