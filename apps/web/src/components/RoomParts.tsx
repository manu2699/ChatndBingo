import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import type { Lobby, Over, Play } from "../hooks/room";
import { PATTERN_LABELS, patternHelp, specFor } from "@bingo/shared";
import { BingoLetters } from "./BingoLetters";
import { BoardSizePicker } from "./BoardSizePicker";
import { PatternPicker } from "./PatternPicker";
import { Board } from "./Board";
import { CheckIcon, ReplayIcon, ShuffleIcon } from "./icons";
import { InviteButtons } from "./Invite";
import { AvatarStack } from "./Players";
import { AloneCard, Podium, RematchCard, ResultHero, SummaryStrip } from "./Results";

/** Fades and lifts each new phase of the room into place. */
export function PhaseSwitch({ phase, children }: { phase: string; children: ReactNode }) {
	return (
		<AnimatePresence mode="wait" initial={false}>
			<motion.div
				key={phase}
				className="phase"
				initial={{ opacity: 0, y: 16 }}
				animate={{ opacity: 1, y: 0 }}
				exit={{ opacity: 0, y: -10 }}
				transition={{ duration: 0.22, ease: "easeOut" }}>
				{children}
			</motion.div>
		</AnimatePresence>
	);
}

export function InviteCard({ l }: { l: Lobby }) {
	const { room } = l;
	return (
		<section className="card invite" aria-label="Invite friends">
			<div className="invite__info">
				<span className="invite__code" aria-label={`Room code ${room.code.split("").join(" ")}`}>
					{room.code}
				</span>
				<div className="invite__meta">
					<AvatarStack room={room} />
					<span>
						{room.size}×{room.size} · {PATTERN_LABELS[room.pattern]} · {room.players.length} of {room.maxPlayers} · <strong>{l.readyCount} ready</strong>
					</span>
				</div>
			</div>
			<InviteButtons code={room.code} />
		</section>
	);
}

export function LobbyBoard({ l }: { l: Lobby }) {
	return (
		<section className="boardsec">
			<div className="boardsec__head">
				<div>
					<h2>Your board</h2>
					<span className="boardsec__sub">{l.locked ? "Locked in. Change it any time before the start." : "Drag tiles, or tap two to swap"}</span>
				</div>
				<button type="button" className="btn btn--soft btn--sm" disabled={l.locked} onClick={l.shuffle}>
					<motion.span key={l.spin} className="btn__icon" initial={l.spin ? { rotate: -180 } : false} animate={{ rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 18 }}>
						<ShuffleIcon width={16} height={16} />
					</motion.span>
					Shuffle
				</button>
			</div>
			<motion.div className={`board-panel board-panel--lobby${l.locked ? " board-panel--locked" : ""}`} animate={{ scale: l.locked ? 0.98 : 1 }} transition={{ type: "spring", stiffness: 300, damping: 22 }}>
				<Board cells={l.cells} called={[]} mode={l.locked ? "view" : "edit"} onSwap={l.swap} pattern={l.room.pattern} />
			</motion.div>
		</section>
	);
}

/** Pinned actions in the lobby: get ready, then start (host) or wait. */
export function LobbyActions({ l }: { l: Lobby }) {
	if (!l.meReady) {
		return (
			<button type="button" className="btn btn--primary btn--block" disabled={l.busy} onClick={l.ready}>
				<CheckIcon width={18} height={18} /> I'm ready
			</button>
		);
	}
	return (
		<>
			<motion.p className="room__note" aria-live="polite" key={l.note} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
				{l.note}
			</motion.p>
			<div className="row">
				<button type="button" className="btn btn--soft" disabled={l.busy} onClick={l.unready}>
					Change board
				</button>
				{l.isHost && (
					<button type="button" className={`btn btn--primary btn--grow${l.everyoneReady ? " btn--pulse" : ""}`} disabled={!l.everyoneReady || l.busy} onClick={l.start}>
						Start the game
					</button>
				)}
			</div>
		</>
	);
}

export function TurnBanner({ p, hint }: { p: Play; hint: string }) {
	const { myTurn, turnPlayer } = p;
	return (
		<div className="turn-wrap" aria-live="assertive">
			<AnimatePresence mode="popLayout" initial={false}>
				<motion.div
					key={p.room.turn ?? "none"}
					className={`turn${myTurn ? " turn--mine" : ""}`}
					initial={{ opacity: 0, y: -14, scale: 0.97 }}
					animate={{ opacity: 1, y: 0, scale: 1 }}
					exit={{ opacity: 0, y: 14, scale: 0.97 }}
					transition={{ type: "spring", stiffness: 420, damping: 30 }}>
					<div className="turn__text">
						<span className="turn__title">{myTurn ? "Your turn" : `${turnPlayer?.name ?? "Someone"}'s turn`}</span>
						<span className="turn__sub">{myTurn ? hint : turnPlayer && !turnPlayer.connected ? "Offline, skipping soon" : "Waiting for their pick"}</span>
					</div>
					{p.last !== undefined && (
						<span className="turn__last">
							Last{" "}
							<AnimatePresence mode="popLayout" initial={false}>
								<motion.strong key={p.last} initial={{ scale: 1.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 500, damping: 22 }}>
									{p.last}
								</motion.strong>
							</AnimatePresence>
						</span>
					)}
				</motion.div>
			</AnimatePresence>
		</div>
	);
}

export function PlayBoard({ p }: { p: Play }) {
	return (
		<div className={`board-panel board-panel--play${p.myTurn ? " board-panel--live" : ""}`} role="group" aria-label={`Bingo board, ${p.lit} of ${specFor(p.room.size).letters.length} letters`}>
			<BingoLetters lit={p.lit} size={p.room.size} />
			<Board cells={p.cells} called={p.room.called} mode="play" canStrike={p.myTurn} onStrike={p.strike} pattern={p.room.pattern} />
		</div>
	);
}

/** Body of the game-over screen for each of its three states. */
export function OverBody({ o }: { o: Over }) {
	const { room, you } = o;
	if (o.mode === "alone") {
		return (
			<div className="over over--stack">
				<SummaryStrip room={room} you={you} sub="Everyone else has left the room" />
				<AloneCard code={room.code} />
			</div>
		);
	}
	if (o.mode === "voted") {
		return (
			<div className="over over--stack">
				<SummaryStrip room={room} you={you} />
				<RematchCard room={room} you={you} busy={o.busy} onStart={o.rematchNow} />
			</div>
		);
	}
	return (
		<div className={`over result${o.iWon ? " result--win" : ""}`}>
			{o.iWon && <Sprinkles />}
			<ResultHero room={room} you={you} />
			<Podium room={room} you={you} />
		</div>
	);
}

export function OverActions({ o, onLeave }: { o: Over; onLeave: () => void }) {
	const sizePicker = (
		<div className="over__size">
			<span className="field__label">Next game</span>
			<BoardSizePicker id="rematch-size" label="Board size for the next game" value={o.room.size} disabled={o.busy} onChange={(size) => o.setRules({ size })} />
			<PatternPicker id="rematch-pattern" label="Win pattern for the next game" value={o.room.pattern} disabled={o.busy} onChange={(pattern) => o.setRules({ pattern })} />
			<span className="field__hint">
				{patternHelp(o.room.pattern, o.room.size)} Changes apply to everyone in the room.
			</span>
		</div>
	);
	if (o.mode === "voted") {
		return (
			<>
				{sizePicker}
				<button type="button" className="btn btn--link" onClick={onLeave}>
					I'm done, leave room
				</button>
			</>
		);
	}
	return (
		<>
			{sizePicker}
			<div className="row">
				<button type="button" className="btn btn--soft" onClick={o.home}>
					Home
				</button>
				<button type="button" className="btn btn--primary btn--grow" disabled={o.busy} onClick={o.again}>
					{o.mode === "alone" ? (
						"Wait in lobby"
					) : (
						<>
							<ReplayIcon width={18} height={18} /> Play again
						</>
					)}
				</button>
			</div>
			{o.mode === "result" && <p className="room__note">{o.inNote}</p>}
		</>
	);
}

/** Confetti pieces that drift in behind the winner's headline. */
function Sprinkles() {
	const bits = [
		{ c: "pink", x: "14%", y: 8, r: 20 },
		{ c: "mint", x: "82%", y: 40, r: 0 },
		{ c: "gold", x: "70%", y: -4, r: -25 },
		{ c: "navy", x: "8%", y: 90, r: 0 },
		{ c: "pink", x: "90%", y: 112, r: 40 }
	];
	return (
		<span className="sprinkles" aria-hidden>
			{bits.map((b, i) => (
				<motion.i
					key={i}
					className={`sprinkles__bit sprinkles__bit--${b.c}`}
					style={{ left: b.x, top: b.y }}
					initial={{ opacity: 0, y: -30, rotate: b.r - 90 }}
					animate={{ opacity: 1, y: [0, 6, 0], rotate: b.r }}
					transition={{ delay: 0.1 * i, y: { repeat: Infinity, duration: 3 + i * 0.4, ease: "easeInOut" } }}
				/>
			))}
		</span>
	);
}
