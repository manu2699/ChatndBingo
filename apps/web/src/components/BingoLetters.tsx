import { DEFAULT_BOARD_SIZE, specFor, type BoardSize } from "@bingo/shared";
import { motion } from "motion/react";

/** One letter per line needed to win, lit as lines complete: BINGO on 5x5, BINNGOO on 7x7. */
export function BingoLetters({ lit, size = DEFAULT_BOARD_SIZE }: { lit: number; size?: BoardSize }) {
	const { letters } = specFor(size);
	return (
		<div
			className="letters"
			style={{ "--n": letters.length } as React.CSSProperties}
			role="img"
			aria-label={`${lit} of ${letters.length} letters complete`}>
			{letters.map((l, i) => {
				const on = i < lit;
				return (
					<motion.span
						key={i}
						className={`letters__l${on ? " letters__l--lit" : ""}`}
						initial={false}
						animate={on ? { scale: [1, 1.25, 1], rotate: [0, -6, 0] } : { scale: 1, rotate: 0 }}
						transition={{ duration: 0.45, ease: "easeOut" }}>
						{l}
					</motion.span>
				);
			})}
		</div>
	);
}
