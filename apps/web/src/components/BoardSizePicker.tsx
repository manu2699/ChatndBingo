import { BOARD_SIZES, specFor, type BoardSize } from "@bingo/shared";
import { motion } from "motion/react";

interface Props {
	value: BoardSize;
	onChange: (size: BoardSize) => void;
	/** Unique per screen, so the sliding pill doesn't jump between pickers. */
	id: string;
	label?: string;
	disabled?: boolean;
}

/** 5×5 / 7×7 segmented choice, used when creating a room and again for the rematch. */
export function BoardSizePicker({ value, onChange, id, label = "Board size", disabled }: Props) {
	return (
		<div className="tabs" role="radiogroup" aria-label={label}>
			{BOARD_SIZES.map((n) => {
				const on = value === n;
				return (
					<button key={n} type="button" role="radio" aria-checked={on} disabled={disabled} className="tabs__tab" onClick={() => onChange(n)}>
						{on && <motion.span layoutId={`${id}-pill`} className="tabs__pill" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
						<span className="tabs__label">
							{n}×{n} · {specFor(n).letters.join("")}
						</span>
					</button>
				);
			})}
		</div>
	);
}
