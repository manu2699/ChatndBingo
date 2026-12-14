import { BINGO_LETTERS } from "@bingo/shared";
import { motion } from "motion/react";

/** One letter per board column, lit as lines complete. */
export function BingoLetters({ lit }: { lit: number }) {
	return (
		<div className="letters" role="img" aria-label={`${lit} of 5 letters complete`}>
			{BINGO_LETTERS.map((l, i) => {
				const on = i < lit;
				return (
					<motion.span
						key={l}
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
