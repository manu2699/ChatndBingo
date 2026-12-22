import { cleanName, litFor, orderedBoard, type BoardSize, type Pattern, type RoomSnapshot } from "@bingo/shared";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { haptic, play } from "../fx/feedback";
import { joinNames } from "../lib/standings";
import { actions, errorText, useGame } from "../state/game";
import { run, ui, useUi } from "../state/ui";

/** Sounds, buzz and tab title when it becomes your turn. Mount once per room. */
export const useTurnCues = () => {
	const room = useGame((s) => s.room);
	const you = useGame((s) => s.you);
	const strikeEvent = useGame((s) => s.lastStrike);
	const myTurn = room?.phase === "playing" && room.turn === you;

	useEffect(() => {
		if (!myTurn) return;
		play("turn");
		haptic([30, 40, 30]);
		const previous = document.title;
		document.title = "● Your turn · Chat & Bingo";
		return () => {
			document.title = previous;
		};
	}, [myTurn]);

	useEffect(() => {
		if (strikeEvent) play("strike");
	}, [strikeEvent]);
};

/** Leaving: confirm in a sheet, then give up the seat and go home. */
export const useLeave = () => {
	const navigate = useNavigate();
	const open = useUi((s) => s.leaveOpen);
	return {
		open,
		ask: ui.askLeave,
		cancel: ui.cancelLeave,
		confirm: async () => {
			ui.closeAll();
			await actions.leave();
			navigate("/");
		}
	};
};

const useSeat = () => {
	const room = useGame((s) => s.room)!;
	const you = useGame((s) => s.you);
	const busy = useUi((s) => s.busy);
	return { room, you, busy, isHost: room.hostId === you, me: room.players.find((p) => p.id === you) };
};

export const useLobby = () => {
	const seat = useSeat();
	const { room, me, isHost } = seat;
	const board = useGame((s) => s.board);
	const draft = useGame((s) => s.draft);
	const [spin, setSpin] = useState(0);
	const host = room.players.find((p) => p.id === room.hostId);
	const readyCount = room.players.filter((p) => p.ready).length;
	const everyoneReady = room.players.length >= 2 && readyCount === room.players.length;
	const note = !me?.ready
		? null
		: isHost
			? everyoneReady
				? "Everyone's ready."
				: room.players.length < 2
					? "Waiting for friends to join."
					: `Waiting for ${room.players.length - readyCount} more to be ready.`
			: `You're ready. ${host?.name ?? "The host"} starts the game.`;
	return {
		...seat,
		cells: board ?? draft,
		locked: !!board,
		meReady: !!me?.ready,
		readyCount,
		everyoneReady,
		note,
		spin,
		shuffle: () => {
			actions.randomize();
			setSpin((s) => s + 1);
			play("tap");
			haptic(15);
		},
		swap: actions.swap,
		ready: () => run(actions.ready),
		unready: () => run(actions.unready),
		start: () => run(actions.start)
	};
};

export const usePlay = () => {
	const seat = useSeat();
	const { room, me, you } = seat;
	const board = useGame((s) => s.board);
	const myTurn = room.phase === "playing" && room.turn === you;
	return {
		...seat,
		myTurn,
		turnPlayer: room.players.find((p) => p.id === room.turn),
		last: room.called.at(-1),
		lit: litFor(me?.progress ?? 0, room.pattern, room.size),
		cells: board ?? orderedBoard(room.size),
		strike: (n: number) => void run(() => actions.strike(n))
	};
};

export type OverMode = "alone" | "voted" | "result";

export const overMode = (room: RoomSnapshot, you: string | null): OverMode =>
	room.players.length <= 1 ? "alone" : you && room.rematch?.in.includes(you) ? "voted" : "result";

/** A key that changes whenever the room screen should animate to a new state. */
export const useScreenKey = () => {
	const room = useGame((s) => s.room)!;
	const you = useGame((s) => s.you);
	return room.phase === "finished" ? `finished-${overMode(room, you)}` : room.phase;
};

export const useOver = () => {
	const seat = useSeat();
	const { room, you } = seat;
	const navigate = useNavigate();
	const yes = room.rematch?.in ?? [];
	const mode = overMode(room, you);
	const inNames = room.players.filter((p) => yes.includes(p.id)).map((p) => p.name);
	return {
		...seat,
		mode,
		iWon: !!you && room.winners.includes(you),
		inNote: `Everyone gets a fresh board.${inNames.length ? ` ${joinNames(inNames)} ${inNames.length === 1 ? "is" : "are"} in.` : ""}`,
		again: () => run(actions.again),
		setRules: (rules: { size?: BoardSize; pattern?: Pattern }) => run(() => actions.setRules(rules)),
		rematchNow: () => run(actions.rematchNow),
		home: () => navigate("/")
	};
};

export type Availability = { state: "checking" | "ok" | "gone" | "full"; players: string[]; maxPlayers: number | null };

/** The invite screen for a room you're not in yet. */
export const useJoinGate = (code: string) => {
	const navigate = useNavigate();
	const saved = useGame((s) => s.name);
	const missed = useGame((s) => s.missed) === code;
	const [name, setName] = useState(saved);
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	const [info, setInfo] = useState<Availability>({ state: "checking", players: [], maxPlayers: null });

	useEffect(() => {
		let cancelled = false;
		actions
			.checkRoom(code)
			.then((s) => {
				if (cancelled) return;
				setInfo({
					state: s?.available ? "ok" : s?.reason === "no_room" ? "gone" : "full",
					players: s?.players ?? [],
					maxPlayers: s?.maxPlayers ?? null
				});
			})
			.catch(() => !cancelled && setInfo((i) => ({ ...i, state: "ok" })));
		return () => {
			cancelled = true;
		};
	}, [code]);

	const closed = info.state === "gone" || info.state === "full";
	return {
		code,
		name,
		setName,
		error,
		busy,
		info,
		missed,
		closed,
		ok: !!cleanName(name) && !busy && !closed,
		home: () => navigate("/"),
		submit: async (e?: FormEvent) => {
			e?.preventDefault();
			const clean = cleanName(name);
			if (!clean || busy) return;
			setBusy(true);
			setError("");
			try {
				await actions.joinRoom(code, clean);
				play("pop");
			} catch (err) {
				setError(errorText(err));
			} finally {
				setBusy(false);
			}
		}
	};
};

export type JoinGate = ReturnType<typeof useJoinGate>;
export type Lobby = ReturnType<typeof useLobby>;
export type Play = ReturnType<typeof usePlay>;
export type Over = ReturnType<typeof useOver>;
export type { RoomSnapshot };
