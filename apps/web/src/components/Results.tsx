import { goalOf, progressLabel, specFor, winName, type RoomSnapshot } from "@bingo/shared";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type CSSProperties } from "react";
import { joinNames, ordinal, standings, type Standing } from "../lib/standings";
import { useGame } from "../state/game";
import { TicketArt } from "./Art";
import { CrownIcon } from "./icons";
import { InviteButtons } from "./Invite";
import { Avatar } from "./Players";

const winnersOf = (rows: Standing[]) => rows.filter((r) => r.winner);

/** The big headline: BINGO for the winner, your place for everyone else. */
export function ResultHero({ room, you }: { room: RoomSnapshot; you: string | null }) {
	const rows = standings(room, you);
	const me = rows.find((r) => r.you);
	const winners = winnersOf(rows);
	const calls = room.called.length;
	const winnerNames = joinNames(winners.filter((w) => !w.you).map((w) => w.name));

	if (me?.winner) {
		return (
			<section className="hero hero--win" aria-live="polite">
				<span className="eyebrow">GAME OVER · {calls} CALLS</span>
				<h1 className="hero__title hero__title--bingo">{specFor(room.size).letters.join("")}!</h1>
				<p className="hero__sub hero__sub--strong">{winners.length > 1 ? `You tied with ${winnerNames}` : "You win this round"}</p>
			</section>
		);
	}
	if (!winners.length) {
		return (
			<section className="hero" aria-live="polite">
				<span className="eyebrow">GAME OVER</span>
				<h1 className="hero__title">Game over</h1>
				<p className="hero__sub">Not enough players to keep going.</p>
			</section>
		);
	}
	const best = winners[0]!.progress;
	return (
		<section className="hero" aria-live="polite">
			<span className="eyebrow">
				GAME OVER · {winnerNames.toUpperCase()} {winners.length > 1 ? "WIN" : "WINS"}
			</span>
			<h1 className="hero__title">You came {ordinal(me?.rank ?? rows.length)}</h1>
			<p className="hero__sub">
				{me && me.progress === Math.min(best, goalOf(room.pattern, room.size)) - 1 ? `One ${room.pattern === "lines" ? "line" : "cell"} off. ${winnerNames} got there first.` : `${winnerNames} made ${winName(room.size, room.pattern)} in ${calls} calls.`}
			</p>
		</section>
	);
}

const BLOCK: Record<number, string> = { 1: "podium__block--gold", 2: "podium__block--white", 3: "podium__block--sky" };

/** Top three on a podium (2nd, 1st, 3rd), everyone else in rows below. */
export function Podium({ room, you }: { room: RoomSnapshot; you: string | null }) {
	const { pattern } = room;
	const rows = standings(room, you);
	const top = rows.slice(0, 3);
	const order = top.length >= 2 ? [top[1]!, top[0]!, ...top.slice(2)] : top;
	const rest = rows.slice(3);
	return (
		<div className="results">
			<ol className="podium" aria-label="Top three" style={{ "--cols": order.length } as CSSProperties}>
				{order.map((r) => {
					const step = Math.min(r.rank, 3);
					// Third rises first, the winner last.
					const delay = (3 - step) * 0.18 + 0.1;
					return (
						<li key={r.id} className={`podium__spot podium__spot--${step}`}>
							<motion.div
								className="podium__who"
								initial={{ opacity: 0, y: 14 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ delay: delay + 0.25, type: "spring", stiffness: 380, damping: 22 }}>
								{r.rank === 1 && <CrownIcon className="podium__crown" width={26} height={26} role="img" aria-label="Winner" aria-hidden={false} />}
								<Avatar name={r.name} seat={r.seat} className="podium__avatar" size="var(--podium-av)" />
								<span className="podium__name">{r.you ? "You" : r.name}</span>
								{r.you && r.rank !== 1 && <span className="tag tag--you">YOU</span>}
								<span className="podium__lines">{progressLabel(r.progress, pattern)}</span>
							</motion.div>
							<motion.span
								className={`podium__block ${BLOCK[step]}`}
								style={{ originY: 1 }}
								initial={{ scaleY: 0 }}
								animate={{ scaleY: 1 }}
								transition={{ delay, type: "spring", stiffness: 260, damping: 24 }}>
								{r.rank}
							</motion.span>
						</li>
					);
				})}
			</ol>
			{rest.length > 0 && (
				<ul className="rest" aria-label="Everyone else">
					{rest.map((r, i) => (
						<motion.li
							key={r.id}
							className="rest__row"
							initial={{ opacity: 0, y: -6 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ delay: 0.75 + i * 0.08 }}>
							<span className="rest__rank">{r.rank}</span>
							<Avatar name={r.name} seat={r.seat} size={28} />
							<span className="rest__name">{r.you ? "You" : r.name}</span>
							{r.you && <span className="tag tag--you">YOU</span>}
							<span className="rest__lines">{progressLabel(r.progress, pattern)}</span>
						</motion.li>
					))}
				</ul>
			)}
		</div>
	);
}

/** One-line recap shown above the rematch card. */
export function SummaryStrip({ room, you, sub }: { room: RoomSnapshot; you: string | null; sub?: string }) {
	const rows = standings(room, you);
	const winners = winnersOf(rows);
	const me = rows.find((r) => r.you);
	const title = !winners.length
		? "Game ended early"
		: me?.winner
			? winners.length > 1
				? `You tied with ${progressLabel(me.progress, room.pattern)}`
				: `You won with ${progressLabel(me.progress, room.pattern)}`
			: `${joinNames(winners.map((w) => w.name))} ${winners.length > 1 ? "tied" : "won"} with ${progressLabel(winners[0]!.progress, room.pattern)}`;
	const others = rows.filter((r) => !r.winner).map((r) => `${r.you ? "You" : r.name} ${ordinal(r.rank)}`);
	return (
		<div className="strip">
			<CrownIcon width={26} height={26} />
			<div className="strip__text">
				<span className="strip__title">{title}</span>
				<span className="strip__sub">{sub ?? (others.length ? others.join(" · ") : "Nobody else finished")}</span>
			</div>
		</div>
	);
}

const useCountdown = () => {
	const deadline = useGame((s) => s.rematchDeadline);
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		if (!deadline) return;
		const id = setInterval(() => setNow(Date.now()), 250);
		return () => clearInterval(id);
	}, [deadline]);
	return deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

interface RematchProps {
	room: RoomSnapshot;
	you: string | null;
	busy: boolean;
	onStart: () => void;
}

/** Who's in for the next game, with the countdown for anyone still deciding. */
export function RematchCard({ room, you, busy, onStart }: RematchProps) {
	const seconds = useCountdown();
	const yes = new Set(room.rematch?.in ?? []);
	const isHost = room.hostId === you;
	const host = room.players.find((p) => p.id === room.hostId);
	const deciding = room.players.filter((p) => !yes.has(p.id));
	const inCount = room.players.filter((p) => yes.has(p.id)).length;
	const names = joinNames(deciding.map((p) => (p.id === you ? "You" : p.name)));

	return (
		<section className="card rematch" aria-labelledby="rematch-title">
			<div className="rematch__head">
				<h2 id="rematch-title">Rematch</h2>
				<span className="rematch__count">
					{inCount} of {room.players.length} in
				</span>
			</div>
			<ul className="rematch__list" aria-label="Who is in">
				{room.players.map((p, i) => {
					const isIn = yes.has(p.id);
					return (
						<motion.li key={p.id} layout className="rematch__row">
							<Avatar name={p.name} seat={i} size={32} dim={!p.connected} />
							<span className="rematch__name">
								{p.id === you ? "You" : p.name}
								{p.id === room.hostId && " (host)"}
							</span>
							<AnimatePresence mode="popLayout" initial={false}>
								<motion.span
									key={isIn ? "in" : p.connected ? "deciding" : "off"}
									className={`status${isIn ? " status--in" : p.connected ? " status--deciding" : " status--off"}`}
									initial={{ scale: 0.6, opacity: 0 }}
									animate={{ scale: 1, opacity: 1 }}
									exit={{ scale: 0.6, opacity: 0 }}
									transition={{ type: "spring", stiffness: 520, damping: 26 }}>
									{isIn ? "In" : p.connected ? "Deciding" : "Offline"}
								</motion.span>
							</AnimatePresence>
						</motion.li>
					);
				})}
				{room.rematch?.left.map((l) => (
					<motion.li key={l.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rematch__row rematch__row--left">
						<Avatar name={l.name} seat={0} size={32} className="avatar--gone" />
						<span className="rematch__name">{l.name}</span>
						<span className="status status--left">Left</span>
					</motion.li>
				))}
			</ul>
			<div className="rematch__foot">
				{isHost ? (
					<button type="button" className="btn btn--primary" disabled={busy || inCount < 2} onClick={onStart}>
						{inCount < 2 ? "Waiting for someone to join in" : `Start with ${inCount} players`}
					</button>
				) : (
					<p className="rematch__wait">{host ? `${host.name} can start as soon as 2 players are in.` : "Starting soon."}</p>
				)}
				{deciding.length > 0 && seconds !== null && (
					<p className="rematch__note" aria-live="polite">
						{seconds > 0
							? `${names} ${deciding.length === 1 && deciding[0]!.id !== you ? "has" : "have"} ${clock(seconds)} to decide. After that the rematch starts without them.`
							: "Starting the rematch…"}
					</p>
				)}
			</div>
		</section>
	);
}

/** Shown when everyone else has left after the game. */
export function AloneCard({ code }: { code: string }) {
	return (
		<section className="card alone">
			<TicketArt className="alone__art" />
			<h2>You're the only one left</h2>
			<p className="alone__text">Bingo needs at least 2 players. Share the code and wait in the lobby, or head home.</p>
			<div className="alone__code">
				<span className="alone__value" aria-label={`Room code ${code.split("").join(" ")}`}>
					{code}
				</span>
				<InviteButtons code={code} />
			</div>
		</section>
	);
}
