import { MAX_NAME_LENGTH } from "@bingo/shared";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import type { JoinGate } from "../hooks/room";
import { joinNames } from "../lib/standings";
import { Avatar } from "./Players";

export function CodeTiles({ code }: { code: string }) {
	return (
		<div className="tiles" aria-label={`Room code ${code.split("").join(" ")}`}>
			{code.split("").map((c, i) => (
				<motion.span
					key={i}
					className="tiles__tile"
					aria-hidden
					initial={{ y: 18, opacity: 0, rotate: -6 }}
					animate={{ y: 0, opacity: 1, rotate: 0 }}
					transition={{ delay: 0.06 * i, type: "spring", stiffness: 420, damping: 20 }}>
					{c}
				</motion.span>
			))}
		</div>
	);
}

export function JoinPresence({ g }: { g: JoinGate }) {
	const { players, maxPlayers } = g.info;
	if (!players.length) return null;
	return (
		<motion.div className="presence" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
			<span className="presence__avatars">
				{players.slice(0, 4).map((p, i) => (
					<Avatar key={p} name={p} seat={i} size={30} />
				))}
			</span>
			<span>
				{joinNames(players)} {players.length === 1 ? "is" : "are"} in
				{maxPlayers ? ` · ${players.length} of ${maxPlayers}` : ""}
			</span>
		</motion.div>
	);
}

export function JoinForm({ g, spinner }: { g: JoinGate; spinner: ReactNode }) {
	return (
		<form className="card form join__form" onSubmit={g.submit}>
			{g.info.state === "gone" && <p className="form-error">This room doesn't exist anymore.</p>}
			{g.info.state === "full" && <p className="form-error">This room is full or already playing.</p>}
			<label className="field">
				<span className="field__label">Your name</span>
				<input
					className="field__input"
					value={g.name}
					maxLength={MAX_NAME_LENGTH}
					autoComplete="nickname"
					enterKeyHint="go"
					placeholder="What should friends call you?"
					onChange={(e) => g.setName(e.target.value)}
				/>
			</label>
			<button type="submit" className="btn btn--primary" disabled={!g.ok}>
				{g.busy ? spinner : g.missed ? "Join back" : "Join room"}
			</button>
			{g.error && (
				<p className="form-error" role="alert">
					{g.error}
				</p>
			)}
			<button type="button" className="btn btn--link" onClick={g.home}>
				Not this room? Go home
			</button>
		</form>
	);
}
