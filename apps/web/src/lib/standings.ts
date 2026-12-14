import type { RoomSnapshot } from "@bingo/shared";

export interface Standing {
	id: string;
	name: string;
	lines: number;
	/** 1 for the winners; others share a rank when their lines tie. */
	rank: number;
	/** Join order, which picks the avatar colour. */
	seat: number;
	you: boolean;
	winner: boolean;
}

/** Players ordered for the results: winners first, then by lines. */
export const standings = (room: RoomSnapshot, you: string | null): Standing[] => {
	const rows = room.players.map((p, seat) => ({
		id: p.id,
		name: p.name,
		lines: p.lines,
		seat,
		you: p.id === you,
		winner: room.winners.includes(p.id),
		rank: 0
	}));
	// Every winner ranks 1st however many lines they had; the rest rank by lines.
	const score = (r: (typeof rows)[number]) => (r.winner ? 1000 : r.lines);
	rows.sort((a, b) => score(b) - score(a) || b.lines - a.lines || a.seat - b.seat);
	for (const r of rows) r.rank = 1 + rows.filter((o) => score(o) > score(r)).length;
	return rows;
};

export const ordinal = (n: number) => {
	const tens = n % 100;
	if (tens >= 11 && tens <= 13) return `${n}th`;
	return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
};

/** "Ann", "Ann and Bo", "Ann, Bo and Cy". */
export const joinNames = (names: string[]) =>
	names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

export const lineCount = (n: number) => `${n} ${n === 1 ? "line" : "lines"}`;
