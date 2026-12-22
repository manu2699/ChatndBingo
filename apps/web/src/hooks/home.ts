import { DEFAULT_BOARD_SIZE, DEFAULT_PATTERN, DEFAULT_PLAYERS, type BoardSize, type Pattern, ROOM_CODE_LENGTH, cleanName, normalizeCode } from "@bingo/shared";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { play } from "../fx/feedback";
import { actions, errorText, useGame } from "../state/game";

/** Create-a-room form: state and submit, shared by both layouts. */
export const useCreateForm = () => {
	const navigate = useNavigate();
	const savedName = useGame((s) => s.name);
	const [name, setName] = useState(savedName);
	const [size, setSize] = useState(DEFAULT_PLAYERS);
	const [board, setBoard] = useState<BoardSize>(DEFAULT_BOARD_SIZE);
	const [pattern, setPattern] = useState<Pattern>(DEFAULT_PATTERN);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const submit = async (e?: FormEvent) => {
		e?.preventDefault();
		const clean = cleanName(name);
		if (!clean || busy) return;
		setBusy(true);
		setError("");
		try {
			const code = await actions.createRoom(clean, size, board, pattern);
			play("pop");
			if (code) navigate(`/room/${code}`);
		} catch (err) {
			setError(errorText(err));
		} finally {
			setBusy(false);
		}
	};
	return { name, setName, size, setSize, board, setBoard, pattern, setPattern, busy, error, submit, ok: !!cleanName(name) };
};

/** Join-by-code form: checks the room exists before moving on. */
export const useJoinForm = () => {
	const navigate = useNavigate();
	const [code, setCode] = useState("");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [shake, setShake] = useState(0);
	const submit = async (e?: FormEvent) => {
		e?.preventDefault();
		const normalized = normalizeCode(code);
		if (!normalized || busy) return;
		setBusy(true);
		setError("");
		try {
			const status = await actions.checkRoom(normalized);
			if (status?.available) navigate(`/room/${normalized}`);
			else {
				setError(status?.reason === "room_full" ? `Room ${normalized} is full or already playing` : `No room called ${normalized}`);
				setShake((s) => s + 1);
			}
		} catch (err) {
			setError(errorText(err));
		} finally {
			setBusy(false);
		}
	};
	return { code, setCode, busy, error, shake, submit, ok: code.length === ROOM_CODE_LENGTH };
};

export type CreateForm = ReturnType<typeof useCreateForm>;
export type JoinForm = ReturnType<typeof useJoinForm>;
