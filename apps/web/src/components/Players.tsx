import type { RoomSnapshot } from "@bingo/shared";
import type { CSSProperties } from "react";
import { goalOf, progressLabel } from "@bingo/shared";
import { CrownIcon } from "./icons";

/** Avatar colours by seat: background, then text. */
const COLORS: [string, string][] = [
	["var(--pink)", "var(--white)"],
	["var(--navy)", "var(--white)"],
	["var(--ink)", "var(--white)"],
	["var(--mint)", "var(--ink)"],
	["var(--gold)", "var(--ink)"],
	["var(--sky-deep)", "var(--ink)"]
];

export function Avatar({ name, seat, size = 28, dim, className = "" }: { name: string; seat: number; size?: number | string; dim?: boolean; className?: string }) {
	const [bg, fg] = COLORS[seat % COLORS.length]!;
	return (
		<span
			className={`avatar${dim ? " avatar--dim" : ""} ${className}`}
			style={{ "--av-bg": bg, "--av-fg": fg, "--av-size": typeof size === "number" ? `${size}px` : size } as CSSProperties}
			aria-hidden>
			{name.slice(0, 1).toUpperCase()}
		</span>
	);
}

/** Overlapping avatars with a ready dot, for the lobby invite card. */
export function AvatarStack({ room }: { room: RoomSnapshot }) {
	return (
		<ul className="stack" aria-label="Players">
			{room.players.map((p, i) => (
				<li key={p.id} className="stack__item" aria-label={`${p.name}${p.ready ? ", ready" : ""}`}>
					<Avatar name={p.name} seat={i} size={26} dim={!p.connected} />
					{p.ready && <span className="stack__ready" />}
				</li>
			))}
		</ul>
	);
}

/** Compact chips under the board on phones. */
export function PlayerChips({ room, you }: { room: RoomSnapshot; you: string | null }) {
	return (
		<ul className="chips" aria-label="Progress per player">
			{room.players.map((p, i) => (
				<li key={p.id} className={`chip${room.turn === p.id ? " chip--turn" : ""}${p.connected ? "" : " chip--off"}`}>
					<Avatar name={p.name} seat={i} size={26} dim={!p.connected} />
					<span className="chip__name">{p.id === you ? "You" : p.name}</span>
					<span className="chip__meta" aria-label={progressLabel(p.progress, room.pattern)}>
						{p.connected ? (room.pattern === "lines" ? p.progress : `${p.progress}/${goalOf(room.pattern, room.size)}`) : "offline"}
					</span>
				</li>
			))}
		</ul>
	);
}

/** Full player list for the desktop side panel. */
export function PlayerList({ room, you }: { room: RoomSnapshot; you: string | null }) {
	const playing = room.phase !== "lobby";
	return (
		<ul className="plist" aria-label="Players">
			{room.players.map((p, i) => (
				<li key={p.id} className={`player${room.turn === p.id ? " player--turn" : ""}${p.id === you ? " player--you" : ""}`}>
					<Avatar name={p.name} seat={i} size={32} dim={!p.connected} />
					<span className="player__name">
						{p.name}
						{p.id === room.hostId && <CrownIcon className="player__crown" width={15} height={15} aria-label="host" />}
						{p.id === you && <span className="tag tag--you">you</span>}
					</span>
					{!p.connected ? (
						<span className="pill-tag pill-tag--off">offline</span>
					) : playing ? (
						<span className="pill-tag">{progressLabel(p.progress, room.pattern)}</span>
					) : p.ready ? (
						<span className="pill-tag pill-tag--ready">ready</span>
					) : (
						<span className="pill-tag pill-tag--wait">choosing</span>
					)}
				</li>
			))}
		</ul>
	);
}
