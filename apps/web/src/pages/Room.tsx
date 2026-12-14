import { normalizeCode } from "@bingo/shared";
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { TicketArt } from "../components/Art";
import { Brand, SoundButton, TopBar } from "../components/TopBar";
import { useJoinGate, useTurnCues } from "../hooks/room";
import { useWide } from "../lib/layout";
import { DesktopJoin } from "../screens/desktop/DesktopJoin";
import { DesktopRoom } from "../screens/desktop/DesktopRoom";
import { MobileJoin } from "../screens/mobile/MobileJoin";
import { MobileRoom } from "../screens/mobile/MobileRoom";
import { useGame } from "../state/game";
import { ui } from "../state/ui";

/** Picks the right screen for /room/:code; layouts differ, data and actions don't. */
export function RoomPage() {
	const { code: raw } = useParams();
	const code = normalizeCode(raw);
	const room = useGame((s) => s.room);
	const resumed = useGame((s) => s.resumed);

	if (!code) return <Notice title="That room code doesn't look right" />;
	if (room && room.code === code) return <InRoom />;
	if (!resumed) return <Notice title="Finding your seat…" busy />;
	return <Gate code={code} />;
}

function InRoom() {
	const wide = useWide();
	useTurnCues();
	// Sheets belong to this room only.
	useEffect(() => ui.closeAll, []);
	return wide ? <DesktopRoom /> : <MobileRoom />;
}

function Gate({ code }: { code: string }) {
	const g = useJoinGate(code);
	return useWide() ? <DesktopJoin g={g} /> : <MobileJoin g={g} />;
}

function Notice({ title, busy }: { title: string; busy?: boolean }) {
	const navigate = useNavigate();
	return (
		<div className="screen">
			<TopBar left={<Brand />} right={<SoundButton />} />
			<main className="screen__scroll notice">
				<TicketArt className="notice__art" />
				<h1>{title}</h1>
				{busy ? (
					<span className="spinner spinner--lg" aria-hidden />
				) : (
					<button type="button" className="btn btn--primary" onClick={() => navigate("/")}>
						Back home
					</button>
				)}
			</main>
		</div>
	);
}
