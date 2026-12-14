import { AnimatePresence, motion } from "motion/react";
import { useGame } from "../state/game";

export function Toasts() {
	const toasts = useGame((s) => s.toasts);
	return (
		<div className="toasts" role="status" aria-live="polite">
			<AnimatePresence initial={false}>
				{toasts.map((t) => (
					<motion.div
						key={t.id}
						layout
						className={`toast toast--${t.tone}`}
						initial={{ opacity: 0, y: -16, scale: 0.96 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: -10, scale: 0.96 }}
						transition={{ type: "spring", stiffness: 500, damping: 36 }}>
						{t.text}
					</motion.div>
				))}
			</AnimatePresence>
		</div>
	);
}
