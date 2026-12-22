import { describe, expect, test } from "bun:test";
import { orderedBoard, type Pattern } from "@bingo/shared";
import {
	GameError,
	addPlayer,
	canStart,
	checkToken,
	createRoom,
	nextTurn,
	forceRematch,
	rematchSettled,
	resolveRematch,
	voteRematch,
	removePlayer,
	setConnected,
	setRules,
	setReady,
	snapshot,
	startGame,
	strike,
	type PlayerState,
	type RoomState
} from "./engine";

const reversed = () => orderedBoard().reverse();

const lobby = (names = ["Ann", "Bo"]) => {
	const { room, host } = createRoom("ABCDE", names[0]!, 6);
	const players = [host, ...names.slice(1).map((n) => addPlayer(room, n))];
	return { room, players };
};

const started = () => {
	const { room, players } = lobby();
	setReady(room, players[0]!.id, orderedBoard());
	setReady(room, players[1]!.id, reversed());
	startGame(room, players[0]!.id);
	return { room, ann: players[0]!, bo: players[1]! };
};

const code = (fn: () => unknown) => {
	try {
		fn();
	} catch (e) {
		return e instanceof GameError ? e.code : "other";
	}
	return "none";
};

describe("lobby", () => {
	test("rejects duplicate names and full rooms", () => {
		const { room } = lobby(["Ann", "Bo"]);
		expect(code(() => addPlayer(room, "bo"))).toBe("name_taken");
		room.maxPlayers = 2;
		expect(code(() => addPlayer(room, "Cy"))).toBe("room_full");
	});

	test("cannot start until everyone is ready, and only the host can", () => {
		const { room, players } = lobby();
		expect(canStart(room)).toBe(false);
		setReady(room, players[0]!.id, orderedBoard());
		expect(code(() => startGame(room, players[0]!.id))).toBe("not_ready");
		setReady(room, players[1]!.id, reversed());
		expect(code(() => startGame(room, players[1]!.id))).toBe("not_host");
		startGame(room, players[0]!.id);
		expect(room.phase).toBe("playing");
		expect(room.turn).toBe(players[0]!.id);
	});

	test("rejects invalid boards", () => {
		const { room, players } = lobby();
		expect(code(() => setReady(room, players[0]!.id, [1, 2, 3]))).toBe("bad_board");
	});

	test("tokens are checked", () => {
		const { room, players } = lobby();
		expect(checkToken(room, players[0]!.id, players[0]!.token).id).toBe(players[0]!.id);
		expect(code(() => checkToken(room, players[0]!.id, "x".repeat(players[0]!.token.length)))).toBe("bad_session");
		expect(code(() => checkToken(room, "nobody", "x"))).toBe("bad_session");
	});
});

describe("play", () => {
	test("enforces turn order and rejects repeats", () => {
		const { room, ann, bo } = started();
		expect(code(() => strike(room, bo.id, 1))).toBe("not_your_turn");
		const res = strike(room, ann.id, 1);
		expect(res.next).toBe(bo.id);
		expect(code(() => strike(room, bo.id, 1))).toBe("already_called");
		expect(code(() => strike(room, bo.id, 99))).toBe("bad_message");
	});

	test("first to five lines wins and the game finishes", () => {
		const { room, ann, bo } = started();
		// Ann's board is 1..25 row-major: calling 1-20 gives 4 rows; 21 then gives column 0 + anti-diagonal.
		let turn = ann.id;
		let last;
		for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]) {
			last = strike(room, turn, n);
			if (last.winners.length) break;
			turn = last.next!;
		}
		expect(last!.winners.length).toBeGreaterThan(0);
		expect(room.phase).toBe("finished");
		expect(room.turn).toBeNull();
		expect(room.winners).toEqual(last!.winners);
		expect(code(() => strike(room, bo.id, 22))).toBe("bad_phase");
	});

	test("a 7x7 room needs a 49-number board and seven lines", () => {
		const { room, host } = createRoom("ABCDE", "Ann", 4, Date.now(), 7);
		const bo = addPlayer(room, "Bo");
		expect(code(() => setReady(room, host.id, orderedBoard(5)))).toBe("bad_board");
		setReady(room, host.id, orderedBoard(7));
		setReady(room, bo.id, orderedBoard(7).reverse());
		startGame(room, host.id);
		expect(snapshot(room).size).toBe(7);
		expect(code(() => strike(room, host.id, 50))).toBe("bad_message");

		// Ann's board is 1..49 row-major: rows 0-5 are 1..42 (six lines), then 43 adds column 0 and the anti-diagonal.
		let turn = host.id;
		let last;
		for (let n = 1; n <= 43; n++) {
			last = strike(room, turn, n);
			if (n < 43) {
				expect(last.winners).toEqual([]);
				turn = last.next!;
			}
		}
		expect(last!.winners).toContain(host.id);
		expect(room.phase).toBe("finished");
	});

	test("any player can change the rules, but only between games", () => {
		const { room, ann, bo } = started();
		expect(code(() => setRules(room, bo.id, { size: 7 }))).toBe("bad_phase");
		room.phase = "finished";
		expect(setRules(room, bo.id, { size: 7 })).toBe(true);
		expect(room.size).toBe(7);
		expect(setRules(room, ann.id, { size: 7 })).toBe(false);
		expect(setRules(room, ann.id, { size: 5, pattern: "x" })).toBe(true);
		expect(snapshot(room)).toMatchObject({ size: 5, pattern: "x" });
		expect(setRules(room, bo.id, { pattern: "x" })).toBe(false);
	});

	test.each([
		["x", [1, 7, 13, 19, 25, 5, 9, 17, 21]],
		["frame", [1, 2, 3, 4, 5, 6, 10, 11, 15, 16, 20, 21, 22, 23, 24, 25]],
		["plus", [3, 8, 11, 12, 13, 14, 15, 18, 23]],
		["t", [1, 2, 3, 4, 5, 8, 13, 18, 23]],
		["l", [1, 6, 11, 16, 21, 22, 23, 24, 25]]
	] as [Pattern, number[]][])("the %s pattern wins only once its whole shape is struck", (pattern, cells) => {
		const { room, host } = createRoom("ABCDE", "Ann", 4, Date.now(), 5, pattern);
		const bo = addPlayer(room, "Bo");
		setReady(room, host.id, orderedBoard());
		setReady(room, bo.id, reversed());
		startGame(room, host.id);
		// Ann's board is 1..25 row-major, so her shape is exactly `cells`. Bo's reversed board is the same
		// shape turned upside down: for symmetric shapes (x, frame) that is the same cells, so they can tie.
		const rest = orderedBoard().filter((n) => !cells.includes(n));
		const order = [...cells.slice(0, -1), ...rest.slice(0, 3)];
		let turn = host.id;
		for (const n of order) {
			const res = strike(room, turn, n);
			expect(res.winners).toEqual([]);
			turn = res.next!;
		}
		expect(snapshot(room).players[0]!.progress).toBe(cells.length - 1);
		const last = strike(room, turn, cells.at(-1)!);
		expect(last.winners).toContain(host.id);
		expect(room.phase).toBe("finished");
	});

	test("rooms saved before 7x7 existed load as 5x5", () => {
		const { room, host } = createRoom("ABCDE", "Ann");
		delete room.size;
		expect(snapshot(room).size).toBe(5);
		setReady(room, host.id, orderedBoard(5));
	});

	test("ties are possible when one call completes several players", () => {
		const { room, players } = lobby();
		setReady(room, players[0]!.id, orderedBoard());
		setReady(room, players[1]!.id, orderedBoard());
		startGame(room, players[0]!.id);
		let turn = players[0]!.id;
		let res;
		for (let n = 1; n <= 25; n++) {
			res = strike(room, turn, n);
			if (res.winners.length) break;
			turn = res.next!;
		}
		expect(res!.winners).toHaveLength(2);
	});

	test("snapshot never leaks boards and reports lines", () => {
		const { room, ann } = started();
		strike(room, ann.id, 1);
		const snap = snapshot(room);
		expect(JSON.stringify(snap)).not.toContain("board");
		expect(JSON.stringify(snap)).not.toContain(ann.token);
		expect(snap.called).toEqual([1]);
	});

	test("rematch needs everyone, or the host and one more", () => {
		const { room, players } = lobby(["Ann", "Bo", "Cy"]);
		const [ann, bo, cy] = players as [PlayerState, PlayerState, PlayerState];
		players.forEach((p) => setReady(room, p.id, orderedBoard()));
		startGame(room, ann.id);
		expect(code(() => voteRematch(room, ann.id, 20_000))).toBe("bad_phase");
		room.phase = "finished";

		voteRematch(room, bo.id, 20_000, 1_000);
		expect(room.rematch!.deadline).toBe(21_000);
		expect(snapshot(room, 6_000).rematch!.msLeft).toBe(15_000);
		expect(code(() => forceRematch(room, ann.id))).toBe("not_ready");
		expect(code(() => forceRematch(room, bo.id))).toBe("not_host");

		voteRematch(room, ann.id, 20_000, 2_000);
		expect(room.rematch!.deadline).toBe(21_000);
		expect(rematchSettled(room)).toBe(false);
		forceRematch(room, ann.id);

		const dropped = resolveRematch(room);
		expect(dropped.map((p) => p.id)).toEqual([cy.id]);
		expect(room.phase as string).toBe("lobby");
		expect(room.players.map((p) => p.id)).toEqual([ann.id, bo.id]);
		expect(room.players.every((p) => !p.ready && p.board === null)).toBe(true);
		expect(room.rematch).toBeNull();
		expect(snapshot(room).rematch).toBeNull();
	});

	test("a player leaving after the game shows as left and can settle the vote", () => {
		const { room, players } = lobby(["Ann", "Bo", "Cy"]);
		const [ann, bo, cy] = players as [PlayerState, PlayerState, PlayerState];
		room.phase = "finished";
		voteRematch(room, ann.id, 20_000);
		voteRematch(room, bo.id, 20_000);
		removePlayer(room, cy.id);
		expect(room.rematch!.left).toEqual([{ id: cy.id, name: "Cy" }]);
		expect(rematchSettled(room)).toBe(true);
	});

	test("the host is handed on when the host sits the rematch out", () => {
		const { room, players } = lobby(["Ann", "Bo"]);
		room.phase = "finished";
		voteRematch(room, players[1]!.id, 20_000);
		resolveRematch(room);
		expect(room.hostId).toBe(players[1]!.id);
	});
});

describe("turn handling", () => {
	test("skips disconnected players", () => {
		const { room, players } = lobby(["Ann", "Bo", "Cy"]);
		setConnected(room, players[1]!.id, false);
		expect(nextTurn(room, players[0]!.id)).toBe(players[2]!.id);
		expect(nextTurn(room, players[2]!.id)).toBe(players[0]!.id);
	});

	test("removing the player on turn passes it on; too few players ends the game", () => {
		const { room, players } = lobby(["Ann", "Bo", "Cy"]);
		players.forEach((p) => setReady(room, p.id, orderedBoard()));
		startGame(room, players[0]!.id);
		removePlayer(room, players[0]!.id);
		expect(room.turn).toBe(players[1]!.id);
		expect(room.hostId).toBe(players[1]!.id);
		removePlayer(room, players[1]!.id);
		expect(room.phase).toBe("finished");
		expect(room.turn).toBeNull();
	});
});

// keep the compiler honest about the exported shape
export type _Room = RoomState;
