import type { ReactNode } from "react";
import logo from "../assets/logo.png";
import { setSound, useSound } from "../fx/prefs";
import { SoundOffIcon, SoundOnIcon } from "./icons";

export function TopBar({ left, center, right }: { left?: ReactNode; center?: ReactNode; right?: ReactNode }) {
	return (
		<header className="topbar">
			<div className="topbar__side">{left}</div>
			<div className="topbar__center">{center}</div>
			<div className="topbar__side topbar__side--end">{right}</div>
		</header>
	);
}

export function Brand() {
	return (
		<a className="brand" href="/">
			<img src={logo} alt="" width={32} height={32} />
			<span>Chat &amp; Bingo</span>
		</a>
	);
}

export function SoundButton() {
	const sound = useSound();
	return (
		<button
			type="button"
			className="icon-btn"
			aria-pressed={sound}
			aria-label={sound ? "Mute sounds" : "Turn sounds on"}
			onClick={() => setSound(!sound)}>
			{sound ? <SoundOnIcon /> : <SoundOffIcon />}
		</button>
	);
}
