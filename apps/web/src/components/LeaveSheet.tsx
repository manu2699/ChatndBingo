import type { Phase } from "@bingo/shared";
import { LeaveIcon } from "./icons";
import { Sheet } from "./Sheet";

const BODY: Record<Phase, string> = {
	lobby: "Your seat opens up for someone else. You can join again with the code while there's room.",
	playing: "The game keeps going without you, and your board and lines are lost.",
	finished: "You'll miss the rematch. Everyone else can still play on."
};

const STAY: Record<Phase, string> = { lobby: "Stay", playing: "Stay and play", finished: "Stay" };

interface Props {
	open: boolean;
	code: string;
	phase: Phase;
	variant: "bottom" | "center";
	onConfirm: () => void;
	onCancel: () => void;
}

export function LeaveSheet({ open, code, phase, variant, onConfirm, onCancel }: Props) {
	return (
		<Sheet open={open} onClose={onCancel} variant={variant} labelledBy="leave-title" className="leave">
			<div className="leave__head">
				<span className="leave__icon" aria-hidden>
					<LeaveIcon width={24} height={24} />
				</span>
				<h2 id="leave-title">Leave room {code}?</h2>
			</div>
			<p className="leave__text">{BODY[phase]}</p>
			<div className={`leave__actions leave__actions--${variant}`}>
				<button type="button" className="btn btn--primary" onClick={onConfirm}>
					Leave room
				</button>
				{/* Staying is the safe choice, so it gets focus first. */}
				<button type="button" className="btn btn--dark" onClick={onCancel} data-autofocus>
					{STAY[phase]}
				</button>
			</div>
			{variant === "center" && <p className="leave__hint">Press Esc to stay</p>}
		</Sheet>
	);
}
