import { AnimatePresence, motion, useDragControls, type PanInfo } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])';

interface Props {
	open: boolean;
	onClose: () => void;
	/** Bottom sheet (phones) or centred dialog (desktop). */
	variant: "bottom" | "center";
	labelledBy?: string;
	label?: string;
	className?: string;
	children: ReactNode;
}

/**
 * Modal surface with motion. Traps focus, closes on Esc or a tap outside,
 * returns focus to whatever opened it, and the bottom variant can be dragged down.
 */
export function Sheet({ open, onClose, variant, labelledBy, label, className = "", children }: Props) {
	return createPortal(
		<AnimatePresence>
			{open && (
				<Panel onClose={onClose} variant={variant} labelledBy={labelledBy} label={label} className={className}>
					{children}
				</Panel>
			)}
		</AnimatePresence>,
		document.body
	);
}

function Panel({ onClose, variant, labelledBy, label, className, children }: Omit<Props, "open">) {
	const ref = useRef<HTMLElement>(null);
	const drag = useDragControls();
	const bottom = variant === "bottom";

	useEffect(() => {
		const opener = document.activeElement as HTMLElement | null;
		const panel = ref.current;
		(panel?.querySelector<HTMLElement>("[data-autofocus]") ?? panel)?.focus({ preventScroll: true });

		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				e.preventDefault();
				onClose();
				return;
			}
			if (e.key !== "Tab" || !panel) return;
			const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
			if (!items.length) return;
			const first = items[0]!;
			const last = items.at(-1)!;
			if (e.shiftKey && document.activeElement === first) {
				e.preventDefault();
				last.focus();
			} else if (!e.shiftKey && document.activeElement === last) {
				e.preventDefault();
				first.focus();
			}
		};
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("keydown", onKey);
			opener?.focus?.({ preventScroll: true });
		};
	}, [onClose]);

	const onDragEnd = (_: unknown, info: PanInfo) => {
		if (info.offset.y > 120 || info.velocity.y > 600) onClose();
	};

	return (
		<div className={`layer layer--${variant}`}>
			<motion.div
				className="layer__backdrop"
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				exit={{ opacity: 0 }}
				transition={{ duration: 0.2 }}
				onClick={onClose}
			/>
			<motion.section
				ref={ref}
				role="dialog"
				aria-modal="true"
				aria-labelledby={labelledBy}
				aria-label={label}
				tabIndex={-1}
				className={`sheet sheet--${variant} ${className}`}
				initial={bottom ? { y: "100%" } : { opacity: 0, scale: 0.94, y: 16 }}
				animate={bottom ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
				exit={bottom ? { y: "100%" } : { opacity: 0, scale: 0.96, y: 8 }}
				transition={{ type: "spring", stiffness: 420, damping: 38 }}
				drag={bottom ? "y" : false}
				dragControls={drag}
				dragListener={false}
				dragConstraints={{ top: 0, bottom: 0 }}
				dragElastic={{ top: 0, bottom: 0.6 }}
				onDragEnd={onDragEnd}>
				{bottom && (
					<span
						className="sheet__grip"
						aria-hidden
						onPointerDown={(e) => {
							e.preventDefault();
							drag.start(e);
						}}
					/>
				)}
				{children}
			</motion.section>
		</div>
	);
}
