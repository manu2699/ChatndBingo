import { TicketArt } from "../../components/Art";
import { Spinner } from "../../components/HomeParts";
import { BackIcon } from "../../components/icons";
import { JoinPresence, JoinForm, CodeTiles } from "../../components/JoinParts";
import { SoundButton, TopBar } from "../../components/TopBar";
import type { JoinGate } from "../../hooks/room";

/** Phone invite screen: the room up top, the form at the bottom where thumbs are. */
export function MobileJoin({ g }: { g: JoinGate }) {
	return (
		<div className="screen screen--join">
			<span className="blob blob--c" aria-hidden />
			<TopBar
				left={
					<button type="button" className="icon-btn" aria-label="Back home" onClick={g.home}>
						<BackIcon />
					</button>
				}
				center={<span className="topbar__title">{g.missed ? "Rematch" : "Invite"}</span>}
				right={<SoundButton />}
			/>
			<main className="screen__scroll join">
				<div className="join__top">
					<TicketArt className="join__art" label="An invite ticket with a room code" />
					<p className="join__lead">{g.missed ? "The rematch started without you. Join back into" : "You're invited to room"}</p>
					<CodeTiles code={g.code} />
					<JoinPresence g={g} />
				</div>
				<JoinForm g={g} spinner={<Spinner />} />
			</main>
		</div>
	);
}
