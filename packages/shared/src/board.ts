/** Supported board sizes. A 7x7 game spells BINNGOO instead of BINGO. */
export const BOARD_SIZES = [5, 7] as const;
export type BoardSize = (typeof BOARD_SIZES)[number];
export const DEFAULT_BOARD_SIZE: BoardSize = 5;

export interface BoardSpec {
	size: BoardSize;
	cells: number;
	/** Completed lines needed to win; also the number of letters in the meter. */
	linesToWin: number;
	letters: readonly string[];
}

const spec = (size: BoardSize, letters: string): BoardSpec => ({
	size,
	cells: size * size,
	linesToWin: letters.length,
	letters: [...letters]
});

const SPECS: Record<BoardSize, BoardSpec> = {
	5: spec(5, "BINGO"),
	7: spec(7, "BINNGOO")
};

export const isBoardSize = (n: unknown): n is BoardSize => n === 5 || n === 7;

export const specFor = (size: BoardSize = DEFAULT_BOARD_SIZE): BoardSpec => SPECS[size];

/** A board is size*size numbers (1..size*size, each exactly once), row-major. */
export type Board = readonly number[];

const buildLines = (size: number): number[][] => {
	const lines: number[][] = [];
	for (let r = 0; r < size; r++) lines.push(Array.from({ length: size }, (_, c) => r * size + c));
	for (let c = 0; c < size; c++) lines.push(Array.from({ length: size }, (_, r) => r * size + c));
	lines.push(Array.from({ length: size }, (_, i) => i * size + i));
	lines.push(Array.from({ length: size }, (_, i) => i * size + (size - 1 - i)));
	return lines;
};

const LINES_BY_SIZE: Record<BoardSize, readonly (readonly number[])[]> = {
	5: buildLines(5),
	7: buildLines(7)
};

/** Every line (rows, columns, 2 diagonals) as cell indexes. */
export const linesFor = (size: BoardSize = DEFAULT_BOARD_SIZE) => LINES_BY_SIZE[size];

/** Board size implied by a board's length, or null if it fits no supported size. */
export const sizeOfBoard = (board: Board): BoardSize | null =>
	BOARD_SIZES.find((s) => s * s === board.length) ?? null;

export const orderedBoard = (size: BoardSize = DEFAULT_BOARD_SIZE): number[] =>
	Array.from({ length: size * size }, (_, i) => i + 1);

/** Fisher-Yates shuffle. `random` returns [0, 1). */
export const shuffle = <T>(items: readonly T[], random: () => number = Math.random): T[] => {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[out[i], out[j]] = [out[j] as T, out[i] as T];
	}
	return out;
};

export const randomBoard = (size: BoardSize = DEFAULT_BOARD_SIZE, random?: () => number): number[] =>
	shuffle(orderedBoard(size), random);

/**
 * True when `board` uses 1..n exactly once for a supported size. Pass `size`
 * to require that size; leave it out to accept any supported size.
 */
export const isValidBoard = (board: unknown, size?: BoardSize): board is number[] => {
	if (!Array.isArray(board)) return false;
	const actual = sizeOfBoard(board);
	if (actual === null || (size !== undefined && actual !== size)) return false;
	const cells = actual * actual;
	const seen = new Set<number>();
	for (const n of board) {
		if (!Number.isInteger(n) || n < 1 || n > cells || seen.has(n)) return false;
		seen.add(n);
	}
	return true;
};

export const isValidCall = (n: unknown, size?: BoardSize): n is number => {
	const max = size === undefined ? Math.max(...BOARD_SIZES) ** 2 : size * size;
	return Number.isInteger(n) && (n as number) >= 1 && (n as number) <= max;
};

/** Indexes (into the size's lines) of the lines fully covered by `called`. */
export const completedLines = (board: Board, called: ReadonlySet<number>): number[] => {
	const size = sizeOfBoard(board) ?? DEFAULT_BOARD_SIZE;
	const done: number[] = [];
	linesFor(size).forEach((line, i) => {
		if (line.every((cell) => called.has(board[cell] as number))) done.push(i);
	});
	return done;
};

export const countLines = (board: Board, called: ReadonlySet<number>): number =>
	completedLines(board, called).length;

export const hasBingo = (board: Board, called: ReadonlySet<number>): boolean => {
	const size = sizeOfBoard(board) ?? DEFAULT_BOARD_SIZE;
	return countLines(board, called) >= specFor(size).linesToWin;
};

/** How many of the letters are lit for a given line count. */
export const litLetters = (lines: number, size: BoardSize = DEFAULT_BOARD_SIZE): number =>
	Math.min(lines, specFor(size).letters.length);
