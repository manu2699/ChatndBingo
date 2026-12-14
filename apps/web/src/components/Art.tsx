import type { SVGProps } from "react";

type ArtProps = SVGProps<SVGSVGElement> & { label?: string };

/** A bingo card with chat bubbles. Decorative unless given a label. */
export const CardArt = ({ label, ...p }: ArtProps) => (
	<svg viewBox="0 0 200 140" fill="none" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} {...p}>
		<circle cx="100" cy="74" r="62" fill="#8fc0f9" fillOpacity="0.45"/>
		<path d="M30 22 L33 30 L41 33 L33 36 L30 44 L27 36 L19 33 L27 30 Z" fill="#ffd166"/>
		<path d="M180 92 L182 97 L187 99 L182 101 L180 106 L178 101 L173 99 L178 97 Z" fill="#ffd166"/>
		<g transform="rotate(-8 96 78)">
		<rect x="52" y="30" width="88" height="98" rx="16" fill="#3d5e85"/>
		<rect x="62" y="40" width="20" height="20" rx="6" fill="#ffffff"/>
		<rect x="86" y="40" width="20" height="20" rx="6" fill="#ffffff"/>
		<rect x="110" y="40" width="20" height="20" rx="6" fill="#ffd166"/>
		<rect x="62" y="64" width="20" height="20" rx="6" fill="#ffffff"/>
		<rect x="86" y="64" width="20" height="20" rx="6" fill="#f3506a"/>
		<path d="M91 69l10 10M101 69l-10 10" stroke="#ffffff" strokeWidth="3" strokeLinecap="round"/>
		<rect x="110" y="64" width="20" height="20" rx="6" fill="#ffd166"/>
		<rect x="62" y="88" width="20" height="20" rx="6" fill="#ffffff"/>
		<rect x="86" y="88" width="20" height="20" rx="6" fill="#ffffff"/>
		<rect x="110" y="88" width="20" height="20" rx="6" fill="#ffd166"/>
		<rect x="62" y="114" width="68" height="6" rx="3" fill="#b9d8fd"/>
		</g>
		<rect x="126" y="10" width="62" height="38" rx="16" fill="#f3506a"/>
		<path d="M142 46l-5 13 14-11z" fill="#f3506a"/>
		<circle cx="144" cy="29" r="3.5" fill="#ffffff"/><circle cx="157" cy="29" r="3.5" fill="#ffffff"/><circle cx="170" cy="29" r="3.5" fill="#ffffff"/>
		<rect x="8" y="80" width="52" height="32" rx="14" fill="#ffffff"/>
		<path d="M46 110l9 10-1-12z" fill="#ffffff"/>
		<rect x="18" y="90" width="30" height="4" rx="2" fill="#8fc0f9"/>
		<rect x="18" y="98" width="20" height="4" rx="2" fill="#3d5e85"/>
	</svg>
);

/** An invite ticket with a room code. Decorative unless given a label. */
export const TicketArt = ({ label, ...p }: ArtProps) => (
	<svg viewBox="0 0 200 140" fill="none" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} {...p}>
		<circle cx="100" cy="74" r="62" fill="#8fc0f9" fillOpacity="0.45"/>
		<path d="M40 112 L42 118 L48 120 L42 122 L40 128 L38 122 L32 120 L38 118 Z" fill="#ffd166"/>
		<g transform="rotate(-5 100 78)">
		<rect x="18" y="48" width="164" height="62" rx="16" fill="#ffffff"/>
		<circle cx="18" cy="79" r="9" fill="#b9d8fd"/>
		<circle cx="182" cy="79" r="9" fill="#b9d8fd"/>
		<path d="M148 56v46" stroke="#b9d8fd" strokeWidth="3" strokeLinecap="round" strokeDasharray="4 6"/>
		<rect x="30" y="64" width="19" height="28" rx="6" fill="#3d5e85"/>
		<rect x="53" y="64" width="19" height="28" rx="6" fill="#3d5e85"/>
		<rect x="76" y="64" width="19" height="28" rx="6" fill="#3d5e85"/>
		<rect x="99" y="64" width="19" height="28" rx="6" fill="#3d5e85"/>
		<rect x="122" y="64" width="19" height="28" rx="6" fill="#f3506a"/>
		<path d="M165 70 L167.5 76.5 L174 79 L167.5 81.5 L165 88 L162.5 81.5 L156 79 L162.5 76.5 Z" fill="#ffd166"/>
		</g>
		<circle cx="164" cy="30" r="20" fill="#f3506a"/>
		<path d="M155 30h16M165 24l6 6-6 6" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
		<rect x="22" y="12" width="54" height="30" rx="14" fill="#003372"/>
		<path d="M36 40l-4 11 13-10z" fill="#003372"/>
		<circle cx="38" cy="27" r="3.5" fill="#ffffff"/><circle cx="49" cy="27" r="3.5" fill="#ffffff"/><circle cx="60" cy="27" r="3.5" fill="#ffffff"/>
	</svg>
);
