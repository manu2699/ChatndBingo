import { PATTERNS, PATTERN_LABELS, patternCells, type BoardSize, type Pattern } from "@bingo/shared";
import { motion } from "motion/react";

/** A 5×5 miniature of a pattern: lit squares are the cells you have to cover. */
export function PatternGlyph({ pattern, size = 5 }: { pattern: Pattern; size?: BoardSize }) {
	const lit = new Set(patternCells(pattern, 5) ?? []);
	return (
		<span className="glyph" aria-hidden data-size={size}>
			{Array.from({ length: 25 }, (_, i) => {
				// "Lines" has no fixed shape: show a row and a column, the idea of a line.
				const on = pattern === "lines" ? Math.floor(i / 5) === 2 || i % 5 === 2 : lit.has(i);
				return <i key={i} className={on ? "glyph__on" : undefined} />;
			})}
		</span>
	);
}

interface Props {
	value: Pattern;
	onChange: (pattern: Pattern) => void;
	/** Unique per screen, so the sliding highlight doesn't jump between pickers. */
	id: string;
	label?: string;
	disabled?: boolean;
}

/** Win pattern choice: Classic (N lines, the default), Frame, X, Plus, T, L. */
export function PatternPicker({ value, onChange, id, label = "Win pattern", disabled }: Props) {
	return (
		<div className="patterns" role="radiogroup" aria-label={label}>
			{PATTERNS.map((p) => {
				const on = value === p;
				return (
					<button key={p} type="button" role="radio" aria-checked={on} aria-label={PATTERN_LABELS[p]} disabled={disabled} className="pattern" onClick={() => onChange(p)}>
						{on && <motion.span layoutId={`${id}-pattern`} className="pattern__bg" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
						<PatternGlyph pattern={p} />
						<span className="pattern__label">{PATTERN_LABELS[p]}</span>
					</button>
				);
			})}
		</div>
	);
}
