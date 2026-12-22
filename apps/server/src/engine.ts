import {
	DEFAULT_BOARD_SIZE,
	DEFAULT_PATTERN,
	DEFAULT_PLAYERS,
	MAX_PLAYERS,
	MIN_PLAYERS,
	isValidBoard,
	isValidCall,
	isWin,
	progressOf,
	specFor,
	type BoardSize,
	type ChatMessage,
	type ErrorCode,
	type Phase,
	type Pattern,
	type PublicPlayer,
	type RoomSnapshot
} from "@bingo/shared";

/** Pure, serialisable room state. All rules live here; IO lives in the hub. */
export interface PlayerState {
	id: string;
	name: string;
	token: string;
	ready: boolean;
	connected: boolean;
	board: number[] | null;
}

export interface RematchState {
	/** Players who voted yes, in vote order. */
	in: string[];
	/** Players who left after the game ended, so the vote can show them. */
	left: { id: string; name: string }[];
	/** When undecided players get dropped; set by the first yes vote. */
	deadline: number | null;
}

export interface RoomState {
	code: string;
	phase: Phase;
	hostId: string;
	maxPlayers: number;
	/** Board is size x size. Optional so rooms saved before 7x7 existed still load as 5x5. */
	size?: BoardSize;
	/** How the game is won. Optional so older rooms load as the lines pattern. */
	pattern?: Pattern;
	/** Join order; also the turn order. */
	players: PlayerState[];
	called: number[];
	turn: string | null;
	winners: string[];
	/** Rematch vote while finished. Optional so rooms saved before it existed still load. */
	rematch?: RematchState | null;
	chat: ChatMessage[];
	createdAt: number;
	updatedAt: number;
}

export class GameError extends Error {
	constructor(
		readonly code: ErrorCode,
		message: string
	) {
		super(message);
	}
}

export const CHAT_HISTORY = 50;

const id = () => crypto.randomUUID();
const secret = () => crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");

export const sizeOf = (room: RoomState): BoardSize => room.size ?? DEFAULT_BOARD_SIZE;
export const patternOf = (room: RoomState): Pattern => room.pattern ?? DEFAULT_PATTERN;

export const createRoom = (
	code: string,
	hostName: string,
	maxPlayers = DEFAULT_PLAYERS,
	now = Date.now(),
	boardSize: BoardSize = DEFAULT_BOARD_SIZE,
	pattern: Pattern = DEFAULT_PATTERN
): { room: RoomState; host: PlayerState } => {
	const seats = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, maxPlayers));
	const host = newPlayer(hostName);
	const room: RoomState = {
		code,
		phase: "lobby",
		hostId: host.id,
		maxPlayers: seats,
		size: boardSize,
		pattern,
		players: [host],
		called: [],
		turn: null,
		winners: [],
		rematch: null,
		chat: [],
		createdAt: now,
		updatedAt: now
	};
	return { room, host };
};

const newPlayer = (name: string): PlayerState => ({
	id: id(),
	name,
	token: secret(),
	ready: false,
	connected: true,
	board: null
});

export const findPlayer = (room: RoomState, playerId: string) =>
	room.players.find((p) => p.id === playerId);

const mustFind = (room: RoomState, playerId: string) => {
	const p = findPlayer(room, playerId);
	if (!p) throw new GameError("not_in_room", "You are not in this room");
	return p;
};

export const addPlayer = (room: RoomState, name: string): PlayerState => {
	if (room.phase !== "lobby") throw new GameError("bad_phase", "The game has already started");
	if (room.players.length >= room.maxPlayers) throw new GameError("room_full", "Room is full");
	const taken = room.players.some((p) => p.name.toLowerCase() === name.toLowerCase());
	if (taken) throw new GameError("name_taken", "Someone in the room already has that name");
	const player = newPlayer(name);
	room.players.push(player);
	return player;
};

export const checkToken = (room: RoomState, playerId: string, token: string): PlayerState => {
	const p = findPlayer(room, playerId);
	if (!p || p.token.length !== token.length) throw new GameError("bad_session", "Session expired");
	let diff = 0;
	for (let i = 0; i < token.length; i++) diff |= p.token.charCodeAt(i) ^ token.charCodeAt(i);
	if (diff !== 0) throw new GameError("bad_session", "Session expired");
	return p;
};

export const setReady = (room: RoomState, playerId: string, board: unknown) => {
	const p = mustFind(room, playerId);
	if (room.phase !== "lobby") throw new GameError("bad_phase", "The game has already started");
	const size = sizeOf(room);
	if (!isValidBoard(board, size)) {
		throw new GameError("bad_board", `Board must use 1-${size * size} exactly once`);
	}
	p.board = board;
	p.ready = true;
};

export const setUnready = (room: RoomState, playerId: string) => {
	const p = mustFind(room, playerId);
	if (room.phase !== "lobby") throw new GameError("bad_phase", "The game has already started");
	p.ready = false;
	p.board = null;
};

export const canStart = (room: RoomState) =>
	room.phase === "lobby" && room.players.length >= MIN_PLAYERS && room.players.every((p) => p.ready);

export const startGame = (room: RoomState, playerId: string) => {
	mustFind(room, playerId);
	if (room.hostId !== playerId) throw new GameError("not_host", "Only the host can start");
	if (room.phase !== "lobby") throw new GameError("bad_phase", "The game has already started");
	if (!canStart(room)) throw new GameError("not_ready", "Everyone must be ready (2 players minimum)");
	room.phase = "playing";
	room.called = [];
	room.winners = [];
	room.turn = room.players[0]!.id;
};

/** Next connected player after `fromId` in join order (or `fromId` itself if alone). */
export const nextTurn = (room: RoomState, fromId: string | null): string | null => {
	const n = room.players.length;
	if (n === 0) return null;
	const start = Math.max(0, room.players.findIndex((p) => p.id === fromId));
	for (let step = 1; step <= n; step++) {
		const p = room.players[(start + step) % n]!;
		if (p.connected) return p.id;
	}
	return room.players[start]!.id;
};

export interface StrikeResult {
	n: number;
	by: string;
	next: string | null;
	winners: string[];
}

export const strike = (room: RoomState, playerId: string, n: unknown): StrikeResult => {
	mustFind(room, playerId);
	if (room.phase !== "playing") throw new GameError("bad_phase", "No game in progress");
	if (room.turn !== playerId) throw new GameError("not_your_turn", "It's not your turn");
	const { cells } = specFor(sizeOf(room));
	const pattern = patternOf(room);
	if (!isValidCall(n, sizeOf(room))) throw new GameError("bad_message", `Pick a number from 1 to ${cells}`);
	if (room.called.includes(n)) throw new GameError("already_called", "That number is already struck");

	room.called.push(n);
	const called = new Set(room.called);
	const winners = room.players
		.filter((p) => p.board && isWin(p.board, called, pattern))
		.map((p) => p.id);

	if (winners.length > 0) {
		room.phase = "finished";
		room.winners = winners;
		room.turn = null;
	} else if (room.called.length >= cells) {
		// Unreachable in practice (calling every number completes every line) but keeps the state machine total.
		room.phase = "finished";
		room.turn = null;
	} else {
		room.turn = nextTurn(room, playerId);
	}
	return { n, by: playerId, next: room.turn, winners };
};

/**
 * Between games, any player can change the rules (board size, win pattern) for the
 * next one; everyone gets them. Returns whether anything actually changed.
 */
export const setRules = (
	room: RoomState,
	playerId: string,
	change: { size?: BoardSize; pattern?: Pattern }
): boolean => {
	mustFind(room, playerId);
	if (room.phase !== "finished") throw new GameError("bad_phase", "The rules can only change between games");
	let changed = false;
	if (change.size !== undefined && change.size !== sizeOf(room)) {
		room.size = change.size;
		changed = true;
	}
	if (change.pattern !== undefined && change.pattern !== patternOf(room)) {
		room.pattern = change.pattern;
		changed = true;
	}
	return changed;
};

const rematchOf = (room: RoomState) => (room.rematch ??= { in: [], left: [], deadline: null });

/** Vote yes for a rematch. The first vote starts the countdown for everyone else. */
export const voteRematch = (room: RoomState, playerId: string, windowMs: number, now = Date.now()) => {
	mustFind(room, playerId);
	if (room.phase !== "finished") throw new GameError("bad_phase", "The game isn't over yet");
	const r = rematchOf(room);
	if (!r.in.includes(playerId)) r.in.push(playerId);
	if (r.deadline === null) r.deadline = now + windowMs;
};

/** Everyone still in the room has said yes. */
export const rematchSettled = (room: RoomState) =>
	room.phase === "finished" &&
	!!room.rematch &&
	room.rematch.in.length > 0 &&
	room.players.every((p) => room.rematch!.in.includes(p.id));

/** Host only: start now with whoever is in, as long as that's a real game. */
export const forceRematch = (room: RoomState, playerId: string) => {
	mustFind(room, playerId);
	if (room.hostId !== playerId) throw new GameError("not_host", "Only the host can start the rematch");
	if (room.phase !== "finished") throw new GameError("bad_phase", "The game isn't over yet");
	const inCount = room.rematch?.in.length ?? 0;
	if (inCount < 2 && !rematchSettled(room)) throw new GameError("not_ready", "At least 2 players need to be in");
};

/**
 * Move everyone who said yes to a fresh lobby. Returns the players who did not,
 * who lose their seat.
 */
export const resolveRematch = (room: RoomState): PlayerState[] => {
	const yes = new Set(room.rematch?.in ?? []);
	const dropped = room.players.filter((p) => !yes.has(p.id));
	room.players = room.players.filter((p) => yes.has(p.id));
	if (room.players.length > 0 && !room.players.some((p) => p.id === room.hostId)) {
		room.hostId = (room.players.find((p) => p.connected) ?? room.players[0]!).id;
	}
	resetToLobby(room);
	return dropped;
};

const resetToLobby = (room: RoomState) => {
	room.phase = "lobby";
	room.called = [];
	room.winners = [];
	room.turn = null;
	room.rematch = null;
	for (const p of room.players) {
		p.ready = false;
		p.board = null;
	}
};

export const setConnected = (room: RoomState, playerId: string, connected: boolean) => {
	const p = findPlayer(room, playerId);
	if (p) p.connected = connected;
};

/** Remove a player. Reassigns host, advances the turn, ends the game if too few remain. */
export const removePlayer = (room: RoomState, playerId: string) => {
	const idx = room.players.findIndex((p) => p.id === playerId);
	if (idx === -1) return;
	const wasTurn = room.turn === playerId;
	if (room.phase === "finished") {
		const r = rematchOf(room);
		r.in = r.in.filter((id) => id !== playerId);
		r.left.push({ id: playerId, name: room.players[idx]!.name });
	}
	const prevId = room.players[(idx - 1 + room.players.length) % room.players.length]!.id;
	room.players.splice(idx, 1);

	if (room.hostId === playerId && room.players.length > 0) {
		room.hostId = (room.players.find((p) => p.connected) ?? room.players[0]!).id;
	}
	if (room.phase === "playing") {
		if (room.players.length < MIN_PLAYERS) {
			room.phase = "finished";
			room.turn = null;
		} else if (wasTurn) {
			room.turn = nextTurn(room, prevId);
		}
	}
};

export const addChat = (room: RoomState, from: PlayerState | null, text: string, now = Date.now()) => {
	const msg: ChatMessage = {
		id: id(),
		from: from?.id ?? null,
		name: from?.name ?? "BINGO_BOT",
		text,
		at: now
	};
	room.chat.push(msg);
	if (room.chat.length > CHAT_HISTORY) room.chat.splice(0, room.chat.length - CHAT_HISTORY);
	return msg;
};

export const snapshot = (room: RoomState, now = Date.now()): RoomSnapshot => {
	const pattern = patternOf(room);
	const called = new Set(room.called);
	const live = room.phase !== "lobby";
	const players: PublicPlayer[] = room.players.map((p) => ({
		id: p.id,
		name: p.name,
		ready: p.ready,
		connected: p.connected,
		progress: live && p.board ? progressOf(p.board, called, pattern).done : 0
	}));
	return {
		code: room.code,
		phase: room.phase,
		hostId: room.hostId,
		maxPlayers: room.maxPlayers,
		size: sizeOf(room),
		pattern,
		players,
		called: [...room.called],
		turn: room.turn,
		winners: [...room.winners],
		rematch:
			room.phase === "finished" && room.rematch
				? {
						in: [...room.rematch.in],
						left: room.rematch.left.map((l) => ({ ...l })),
						msLeft: room.rematch.deadline === null ? null : Math.max(0, room.rematch.deadline - now)
					}
				: null
	};
};
