import { ChatPanel } from "../../components/Chat";
import { LeaveIcon } from "../../components/icons";
import { LeaveSheet } from "../../components/LeaveSheet";
import { PlayerList } from "../../components/Players";
import { InviteCard, LobbyActions, LobbyBoard, OverActions, OverBody, PhaseSwitch, PlayBoard, TurnBanner } from "../../components/RoomParts";
import { Brand, SoundButton, TopBar } from "../../components/TopBar";
import { useLeave, useLobby, useOver, usePlay, useScreenKey } from "../../hooks/room";
import { useGame } from "../../state/game";

/**
 * Desktop room: the game in the middle, players and chat always open on the
 * right, and actions sit right under the content instead of pinned to the edge.
 */
export function DesktopRoom() {
	const room = useGame((s) => s.room)!;
	const you = useGame((s) => s.you);
	const leave = useLeave();
	const key = useScreenKey();
	return (
		<div className={`screen screen--room screen--${room.phase}`}>
			<span className="blob blob--c" aria-hidden />
			<TopBar
				left={<Brand />}
				center={<span className="room-pill">ROOM {room.code}</span>}
				right={
					<>
						<button type="button" className="btn btn--soft btn--sm" onClick={leave.ask}>
							<LeaveIcon width={18} height={18} /> Leave
						</button>
						<SoundButton />
					</>
				}
			/>
			<div className="room room--wide">
				<section className="room__col">
					<PhaseSwitch phase={key}>
						{room.phase === "lobby" ? <Lobby /> : room.phase === "playing" ? <Play /> : <Over onLeave={leave.ask} />}
					</PhaseSwitch>
				</section>
				<aside className="room__side">
					{room.phase !== "finished" && <PlayerList room={room} you={you} />}
					<ChatPanel />
				</aside>
			</div>
			<LeaveSheet open={leave.open} code={room.code} phase={room.phase} variant="center" onCancel={leave.cancel} onConfirm={() => void leave.confirm()} />
		</div>
	);
}

function Lobby() {
	const l = useLobby();
	return (
		<main className="room__main">
			<InviteCard l={l} />
			<LobbyBoard l={l} />
			<div className="room__actions">
				<LobbyActions l={l} />
			</div>
		</main>
	);
}

function Play() {
	const p = usePlay();
	return (
		<main className="room__main">
			<div className="play">
				<TurnBanner p={p} hint="Click a number, or use arrow keys and Enter" />
				<PlayBoard p={p} />
			</div>
		</main>
	);
}

function Over({ onLeave }: { onLeave: () => void }) {
	const o = useOver();
	return (
		<main className="room__main">
			<OverBody o={o} />
			<div className="room__actions">
				<OverActions o={o} onLeave={onLeave} />
			</div>
		</main>
	);
}
