import { describe, expect, test } from "bun:test";
import { orderedBoard } from "./board";
import { cleanName, normalizeCode, parseClientMessage } from "./protocol";

const p = (o: unknown) => parseClientMessage(JSON.stringify(o));

describe("protocol", () => {
	test("rejects junk", () => {
		expect(parseClientMessage("nope")).toBeNull();
		expect(parseClientMessage("null")).toBeNull();
		expect(parseClientMessage("x".repeat(5000))).toBeNull();
		expect(p({ t: "unknown" })).toBeNull();
		expect(p({})).toBeNull();
	});

	test("room.create trims the name and bounds maxPlayers", () => {
		expect(p({ t: "room.create", name: "  Ann  " })).toEqual({
			t: "room.create",
			rid: undefined,
			name: "Ann",
			maxPlayers: undefined
		});
		expect(p({ t: "room.create", name: "" })).toBeNull();
		expect(p({ t: "room.create", name: "x".repeat(17) })).toBeNull();
		expect(p({ t: "room.create", name: "a", maxPlayers: 1 })).toBeNull();
		expect(p({ t: "room.create", name: "a", maxPlayers: 7 })).toBeNull();
		expect(p({ t: "room.create", name: "a", maxPlayers: 6 })).not.toBeNull();
	});

	test("room.create accepts only 5 or 7 as the board size", () => {
		expect(p({ t: "room.create", name: "a", size: 7 })).toMatchObject({ size: 7 });
		expect(p({ t: "room.create", name: "a", size: 5 })).toMatchObject({ size: 5 });
		expect(p({ t: "room.create", name: "a", size: 6 })).toBeNull();
		expect(p({ t: "room.create", name: "a", size: "7" })).toBeNull();
	});

	test("7x7 boards and calls up to 49 parse", () => {
		expect(p({ t: "player.ready", board: orderedBoard(7) })).not.toBeNull();
		expect(p({ t: "game.strike", n: 49 })).not.toBeNull();
		expect(p({ t: "game.strike", n: 50 })).toBeNull();
	});

	test("room.create accepts a win pattern", () => {
		expect(p({ t: "room.create", name: "a", pattern: "x" })).toMatchObject({ pattern: "x" });
		expect(p({ t: "room.create", name: "a", pattern: "blackout" })).toBeNull();
	});

	test("game.rules takes a size, a pattern or both, and nothing else", () => {
		expect(p({ t: "game.rules", size: 7 })).toMatchObject({ t: "game.rules", size: 7 });
		expect(p({ t: "game.rules", pattern: "t" })).toMatchObject({ pattern: "t" });
		expect(p({ t: "game.rules", size: 5, pattern: "frame" })).toMatchObject({ size: 5, pattern: "frame" });
		expect(p({ t: "game.rules" })).toBeNull();
		expect(p({ t: "game.rules", size: 9 })).toBeNull();
		expect(p({ t: "game.rules", pattern: "blackout" })).toBeNull();
	});

	test("room codes are case-insensitive and alphabet-checked", () => {
		expect(normalizeCode("abcde")).toBe("ABCDE");
		expect(normalizeCode("ABCD")).toBeNull();
		expect(normalizeCode("ABCD0")).toBeNull(); // 0 is not in the alphabet
		expect(p({ t: "room.join", code: "k7m2q", name: "Bo" })).toMatchObject({ code: "K7M2Q" });
	});

	test("player.ready validates the board", () => {
		expect(p({ t: "player.ready", board: orderedBoard() })).not.toBeNull();
		expect(p({ t: "player.ready", board: [1, 2] })).toBeNull();
	});

	test("game.strike validates the number", () => {
		expect(p({ t: "game.strike", n: 12 })).toMatchObject({ n: 12 });
		expect(p({ t: "game.strike", n: 0 })).toBeNull();
		expect(p({ t: "game.strike", n: "12" })).toBeNull();
	});

	test("chat.send bounds the text and keeps the rid", () => {
		expect(p({ t: "chat.send", text: "hi", rid: "r1" })).toMatchObject({ text: "hi", rid: "r1" });
		expect(p({ t: "chat.send", text: "   " })).toBeNull();
		expect(p({ t: "chat.send", text: "x".repeat(301) })).toBeNull();
	});

	test("cleanName collapses whitespace", () => {
		expect(cleanName("a   b")).toBe("a b");
		expect(cleanName(5)).toBeNull();
	});
});
