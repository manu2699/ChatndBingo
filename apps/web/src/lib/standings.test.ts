import { describe, expect, test } from "bun:test";
import type { RoomSnapshot } from "@bingo/shared";
import { joinNames, ordinal, standings } from "./standings";

const room = (lines: number[], winners: number[]): RoomSnapshot => ({
	code: "ABCDE",
	phase: "finished",
	hostId: "p0",
	size: 5,
	pattern: "lines",
	maxPlayers: 4,
	players: lines.map((l, i) => ({ id: `p${i}`, name: `P${i}`, ready: false, connected: true, progress: l })),
	called: [],
	turn: null,
	winners: winners.map((i) => `p${i}`),
	rematch: null
});

describe("standings", () => {
	test("all winners rank first, the rest by lines with shared ranks", () => {
		const rows = standings(room([4, 5, 6, 2, 4], [1, 2]), "p0");
		expect(rows.map((r) => [r.id, r.rank])).toEqual([
			["p2", 1],
			["p1", 1],
			["p0", 3],
			["p4", 3],
			["p3", 5]
		]);
		expect(rows.find((r) => r.id === "p0")!.you).toBe(true);
	});

	test("ordinals and name lists", () => {
		expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd"]);
		expect(joinNames(["Ann"])).toBe("Ann");
		expect(joinNames(["Ann", "Bo"])).toBe("Ann and Bo");
		expect(joinNames(["Ann", "Bo", "Cy"])).toBe("Ann, Bo and Cy");
	});
});
