import { BOARD_SIZES, MAX_NAME_LENGTH, MAX_PLAYERS, MIN_PLAYERS, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, specFor } from "@bingo/shared";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useNavigate } from "react-router";
import type { CreateForm, JoinForm } from "../hooks/home";
import { useGame } from "../state/game";
import { MinusIcon, PlusIcon } from "./icons";

export const Spinner = () => <span className="spinner" aria-hidden />;

function FormError({ text }: { text: string }) {
	return (
		<AnimatePresence>
			{text && (
				<motion.p className="form-error" role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
					{text}
				</motion.p>
			)}
		</AnimatePresence>
	);
}

export function CreateFields({ f }: { f: CreateForm }) {
	return (
		<>
			<label className="field">
				<span className="field__label">Your name</span>
				<input
					className="field__input"
					value={f.name}
					maxLength={MAX_NAME_LENGTH}
					autoComplete="nickname"
					enterKeyHint="go"
					placeholder="What should friends call you?"
					onChange={(e) => f.setName(e.target.value)}
				/>
			</label>
			<div className="stepper-row">
				<div className="stepper-row__label">
					<span className="field__label">Players</span>
					<span className="field__hint">
						{MIN_PLAYERS} to {MAX_PLAYERS} in a room
					</span>
				</div>
				<div className="stepper" role="group" aria-label="Players in the room">
					<button type="button" className="stepper__btn" aria-label="Fewer players" disabled={f.size <= MIN_PLAYERS} onClick={() => f.setSize((s) => s - 1)}>
						<MinusIcon width={18} height={18} />
					</button>
					<span className="stepper__value" aria-live="polite">
						<AnimatePresence mode="popLayout" initial={false}>
							<motion.span key={f.size} initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }} transition={{ type: "spring", stiffness: 600, damping: 30 }}>
								{f.size}
							</motion.span>
						</AnimatePresence>
					</span>
					<button type="button" className="stepper__btn" aria-label="More players" disabled={f.size >= MAX_PLAYERS} onClick={() => f.setSize((s) => s + 1)}>
						<PlusIcon width={18} height={18} />
					</button>
				</div>
			</div>
			<div className="field">
				<span className="field__label">Board</span>
				<div className="tabs" role="radiogroup" aria-label="Board size">
					{BOARD_SIZES.map((n) => {
						const on = f.board === n;
						return (
							<button key={n} type="button" role="radio" aria-checked={on} className="tabs__tab" onClick={() => f.setBoard(n)}>
								{on && <motion.span layoutId="board-size-pill" className="tabs__pill" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
								<span className="tabs__label">
									{n}×{n} · {specFor(n).letters.join("")}
								</span>
							</button>
						);
					})}
				</div>
				<span className="field__hint">
					{f.board === 7 ? "49 numbers. First to complete 7 lines wins." : "25 numbers. First to complete 5 lines wins."}
				</span>
			</div>
			<FormError text={f.error} />
		</>
	);
}

function CodeInput({ value, onChange, shake }: { value: string; onChange: (v: string) => void; shake: number }) {
	const [focused, setFocused] = useState(false);
	return (
		<label className="field">
			<span className="field__label">Room code</span>
			<motion.span
				className="codebox"
				key={shake}
				initial={false}
				animate={shake ? { x: [0, -10, 10, -6, 6, 0] } : { x: 0 }}
				transition={{ duration: 0.4 }}>
				{Array.from({ length: ROOM_CODE_LENGTH }, (_, i) => (
					<span key={i} className={`codebox__tile${focused && i === Math.min(value.length, ROOM_CODE_LENGTH - 1) ? " codebox__tile--active" : ""}`} aria-hidden>
						<AnimatePresence mode="popLayout" initial={false}>
							{value[i] && (
								<motion.span key={value[i]} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }}>
									{value[i]}
								</motion.span>
							)}
						</AnimatePresence>
					</span>
				))}
				<input
					className="field__input field__input--code"
					value={value}
					maxLength={ROOM_CODE_LENGTH}
					autoComplete="off"
					autoCapitalize="characters"
					autoCorrect="off"
					enterKeyHint="go"
					spellCheck={false}
					aria-label="Room code"
					onFocus={() => setFocused(true)}
					onBlur={() => setFocused(false)}
					onChange={(e) =>
						onChange(
							e.target.value
								.toUpperCase()
								.split("")
								.filter((c) => ROOM_CODE_ALPHABET.includes(c))
								.join("")
						)
					}
				/>
			</motion.span>
		</label>
	);
}

export function JoinFields({ f }: { f: JoinForm }) {
	return (
		<>
			<CodeInput value={f.code} onChange={f.setCode} shake={f.shake} />
			<p className="field__hint">5 letters and numbers. You pick your name on the next step.</p>
			<FormError text={f.error} />
		</>
	);
}

/** Way back into the room this browser still holds a seat in. */
export function Rejoin({ compact }: { compact?: boolean }) {
	const navigate = useNavigate();
	const room = useGame((s) => s.room);
	return (
		<AnimatePresence>
			{room && (
				<motion.button
					type="button"
					className={`rejoin${compact ? " rejoin--compact" : ""}`}
					onClick={() => navigate(`/room/${room.code}`)}
					initial={{ opacity: 0, y: -8 }}
					animate={{ opacity: 1, y: 0 }}
					exit={{ opacity: 0, y: -8 }}>
					<span className="rejoin__dot" aria-hidden />
					<span className="rejoin__text">
						<span className="rejoin__label">You're still in a room</span>
						<span className="rejoin__code">{room.code}</span>
					</span>
					<span className="rejoin__cta">Rejoin</span>
				</motion.button>
			)}
		</AnimatePresence>
	);
}

/** Segmented control; the white pill slides to the chosen tab. */
export function Tabs<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
	return (
		<div className="tabs" role="tablist" aria-label={label}>
			{options.map((o) => {
				const on = o.id === value;
				return (
					<button key={o.id} type="button" role="tab" id={`tab-${o.id}`} aria-controls="tabpanel" aria-selected={on} className="tabs__tab" onClick={() => onChange(o.id)}>
						{on && <motion.span layoutId={`${label}-pill`} className="tabs__pill" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
						<span className="tabs__label">{o.label}</span>
					</button>
				);
			})}
		</div>
	);
}
