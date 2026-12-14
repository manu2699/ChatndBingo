import { ChatDock, ChatSheet } from "../../components/Chat";
import { LeaveIcon } from "../../components/icons";
import { LeaveSheet } from "../../components/LeaveSheet";
import { PlayerChips } from "../../components/Players";
import { InviteCard, LobbyActions, LobbyBoard, OverActions, OverBody, PhaseSwitch, PlayBoard, TurnBanner } from "../../components/RoomParts";
import { SoundButton, TopBar } from "../../components/TopBar";
import { useLeave, useLobby, useOver, usePlay, useScreenKey } from "../../hooks/room";
import { useGame } from "../../state/game";
import { ui, useUi } from "../../state/ui";

/**
 * Phone room: one column. Top bar, the phase's content (scrolls only if the
 * screen is very short), its main action pinned low, and the chat bar at the bottom.
 */
export function MobileRoom() {
	const room = useGame((s) => s.room)!;
	const chatOpen = useUi((s) => s.chatOpen);
	const leave = useLeave();
	const key = useScreenKey();
	return (
		<div className={`screen screen--room screen--${room.phase}`}>
			<span className="blob blob--c" aria-hidden />
			<TopBar
				left={
					<button type="button" className="icon-btn" aria-label="Leave room" onClick={leave.ask}>
						<LeaveIcon />
					</button>
				}
				center={room.phase === "lobby" ? <span className="topbar__title">Lobby</span> : <span className="topbar__code">ROOM {room.code}</span>}
				right={<SoundButton />}
			/>
			<div className="room">
				<PhaseSwitch phase={key}>
					{room.phase === "lobby" ? <Lobby /> : room.phase === "playing" ? <Play /> : <Over onLeave={leave.ask} />}
				</PhaseSwitch>
				<ChatDock onOpen={ui.openChat} />
			</div>
			<ChatSheet open={chatOpen} onClose={ui.closeChat} />
			<LeaveSheet open={leave.open} code={room.code} phase={room.phase} variant="bottom" onCancel={leave.cancel} onConfirm={() => void leave.confirm()} />
		</div>
	);
}

function Lobby() {
	const l = useLobby();
	return (
		<>
			<main className="room__main">
				<InviteCard l={l} />
				<LobbyBoard l={l} />
			</main>
			<div className="room__foot">
				<LobbyActions l={l} />
			</div>
		</>
	);
}

function Play() {
	const p = usePlay();
	return (
		<main className="room__main">
			<div className="play">
				<TurnBanner p={p} hint="Tap a number to call it" />
				<PlayBoard p={p} />
				<PlayerChips room={p.room} you={p.you} />
			</div>
		</main>
	);
}

function Over({ onLeave }: { onLeave: () => void }) {
	const o = useOver();
	return (
		<>
			<main className="room__main">
				<OverBody o={o} />
			</main>
			<div className="room__foot">
				<OverActions o={o} onLeave={onLeave} />
			</div>
		</>
	);
}
