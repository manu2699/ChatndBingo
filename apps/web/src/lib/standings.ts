import type { RoomSnapshot } from "@bingo/shared";

export interface Standing {
	id: string;
	name: string;
	/** Lines completed, or shape cells covered, depending on the room's pattern. */
	progress: number;
	/** 1 for the winners; others share a rank when their progress ties. */
	rank: number;
	/** Join order, which picks the avatar colour. */
	seat: number;
	you: boolean;
	winner: boolean;
}

/** Players ordered for the results: winners first, then by progress. */
export const standings = (room: RoomSnapshot, you: string | null): Standing[] => {
	const rows = room.players.map((p, seat) => ({
		id: p.id,
		name: p.name,
		progress: p.progress,
		seat,
		you: p.id === you,
		winner: room.winners.includes(p.id),
		rank: 0
	}));
	// Every winner ranks 1st however far along they were; the rest rank by progress.
	const score = (r: (typeof rows)[number]) => (r.winner ? 1000 : r.progress);
	rows.sort((a, b) => score(b) - score(a) || b.progress - a.progress || a.seat - b.seat);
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
