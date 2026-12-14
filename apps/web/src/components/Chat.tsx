import { MAX_CHAT_LENGTH, type Phase } from "@bingo/shared";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { play } from "../fx/feedback";
import { actions, errorText, toast, useGame } from "../state/game";
import { ChatIcon, ChevronDownIcon, SendIcon } from "./icons";
import { Sheet } from "./Sheet";

const TYPING_WINDOW_MS = 2500;

const QUICK: Record<Phase, string[]> = {
	lobby: ["Ready when you are", "One sec", "Hi all"],
	playing: ["So close", "Nice pick", "Hurry up"],
	finished: ["gg", "Rematch?", "One more"]
};

const useTypers = () => {
	const room = useGame((s) => s.room);
	const you = useGame((s) => s.you);
	const typing = useGame((s) => s.typing);
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		const id = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(id);
	}, []);
	return room?.players.filter((p) => p.id !== you && now - (typing[p.id] ?? 0) < TYPING_WINDOW_MS) ?? [];
};

/** Marks the chat as on screen while mounted, which clears the unread count. */
const useVisible = () => {
	useEffect(() => {
		actions.setChatVisible(true);
		return () => actions.setChatVisible(false);
	}, []);
};

function ChatLog() {
	const chat = useGame((s) => s.chat);
	const you = useGame((s) => s.you);
	const typers = useTypers();
	const list = useRef<HTMLDivElement>(null);
	const stick = useRef(true);
	const seen = useRef(chat.length);

	// Keep pinned to the newest message unless the reader scrolled up.
	useEffect(() => {
		const el = list.current;
		if (el && stick.current) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
		const latest = chat[chat.length - 1];
		if (chat.length > seen.current && latest && latest.from !== you && latest.from !== null) play("pop");
		seen.current = chat.length;
	}, [chat, you]);

	return (
		<div
			className="chat__list"
			ref={list}
			role="log"
			aria-live="polite"
			onScroll={(e) => {
				const el = e.currentTarget;
				stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
			}}>
			<AnimatePresence initial={false}>
				{chat.map((m) => (
					<motion.div
						key={m.id}
						className={`msg ${m.from === null ? "msg--system" : m.from === you ? "msg--mine" : "msg--theirs"}`}
						initial={{ opacity: 0, y: 10, scale: 0.98 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						transition={{ type: "spring", stiffness: 500, damping: 34 }}>
						{m.from === null || m.from === you ? (
							m.text
						) : (
							<>
								<span className="msg__who">{m.name}</span>
								<span className="msg__text">{m.text}</span>
							</>
						)}
					</motion.div>
				))}
			</AnimatePresence>
			{typers.length > 0 && (
				<div className="typing">
					<span className="typing__dots" aria-hidden>
						<i />
						<i />
						<i />
					</span>
					{typers.map((p) => p.name).join(", ")} {typers.length > 1 ? "are" : "is"} typing
				</div>
			)}
		</div>
	);
}

function ChatForm() {
	const [text, setText] = useState("");
	const [sending, setSending] = useState(false);
	const lastTyping = useRef(0);

	const submit = async (value: string) => {
		const clean = value.trim();
		if (!clean || sending) return;
		setSending(true);
		try {
			await actions.sendChat(clean);
			if (clean === text.trim()) setText("");
			play("send");
		} catch (err) {
			toast(errorText(err), "error");
		} finally {
			setSending(false);
		}
	};

	return (
		<form
			className="chat__form"
			onSubmit={(e) => {
				e.preventDefault();
				void submit(text);
			}}>
			<input
				className="chat__input"
				value={text}
				maxLength={MAX_CHAT_LENGTH}
				placeholder="Say something"
				autoComplete="off"
				enterKeyHint="send"
				aria-label="Message"
				onChange={(e) => {
					setText(e.target.value);
					const t = Date.now();
					if (t - lastTyping.current > 1500) {
						lastTyping.current = t;
						actions.typing();
					}
				}}
			/>
			<button type="submit" className="send" aria-label="Send message" disabled={!text.trim() || sending}>
				<SendIcon />
			</button>
		</form>
	);
}

function QuickReplies({ phase }: { phase: Phase }) {
	const [busy, setBusy] = useState(false);
	return (
		<div className="quick" role="group" aria-label="Quick replies">
			{QUICK[phase].map((q) => (
				<button
					key={q}
					type="button"
					className="quick__btn"
					disabled={busy}
					onClick={async () => {
						setBusy(true);
						try {
							await actions.sendChat(q);
							play("send");
						} catch (err) {
							toast(errorText(err), "error");
						} finally {
							setBusy(false);
						}
					}}>
					{q}
				</button>
			))}
		</div>
	);
}

/** Chat as a panel beside the game on wide screens. */
export function ChatPanel() {
	useVisible();
	const typers = useTypers();
	return (
		<section className="chat chat--panel" aria-label="Chat">
			<div className="chat__head">
				<h2>Chat</h2>
				{typers.length > 0 && <span className="chat__sub">{typers.map((p) => p.name).join(", ")} typing</span>}
			</div>
			<ChatLog />
			<ChatForm />
		</section>
	);
}

/** Chat as a bottom sheet on phones. */
export function ChatSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
	return (
		<Sheet open={open} onClose={onClose} variant="bottom" label="Chat" className="chat chat--sheet">
			<SheetContent onClose={onClose} />
		</Sheet>
	);
}

function SheetContent({ onClose }: { onClose: () => void }) {
	useVisible();
	const room = useGame((s) => s.room);
	const you = useGame((s) => s.you);
	const typers = useTypers();
	if (!room) return null;
	const status =
		room.phase === "playing"
			? room.turn === you
				? "your turn is still on"
				: `${room.players.find((p) => p.id === room.turn)?.name ?? "someone"} is picking`
			: room.phase === "lobby"
				? "waiting in the lobby"
				: "game over";
	return (
		<>
			<div className="chat__head">
				<div className="chat__titles">
					<h2>Chat</h2>
					<span className="chat__sub">
						{typers.length ? `${typers.map((p) => p.name).join(", ")} typing` : `${room.players.length} ${room.players.length === 1 ? "player" : "players"} here · ${status}`}
					</span>
				</div>
				<button type="button" className="icon-btn icon-btn--white" aria-label="Close chat" onClick={onClose}>
					<ChevronDownIcon />
				</button>
			</div>
			<ChatLog />
			<QuickReplies phase={room.phase} />
			<ChatForm />
		</>
	);
}

/** The bar at the bottom of phone screens: newest message and an unread count. */
export function ChatDock({ onOpen }: { onOpen: () => void }) {
	const chat = useGame((s) => s.chat);
	const you = useGame((s) => s.you);
	const unread = useGame((s) => s.unread);
	const latest = [...chat].reverse().find((m) => m.from !== you);
	return (
		<button type="button" className="dock" onClick={onOpen} aria-label={unread ? `Open chat, ${unread} new` : "Open chat"}>
			<ChatIcon width={18} height={18} />
			<span className="dock__text">
				{latest ? (
					latest.from === null ? (
						latest.text
					) : (
						<>
							<strong>{latest.name}:</strong> {latest.text}
						</>
					)
				) : (
					"Say hi to the room"
				)}
			</span>
			<AnimatePresence>
				{unread > 0 && (
					<motion.span
						key="badge"
						className="dock__badge"
						aria-hidden
						initial={{ scale: 0 }}
						animate={{ scale: 1 }}
						exit={{ scale: 0 }}
						transition={{ type: "spring", stiffness: 600, damping: 24 }}>
						{unread > 9 ? "9+" : unread}
					</motion.span>
				)}
			</AnimatePresence>
		</button>
	);
}
