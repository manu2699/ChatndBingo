import { motion } from "motion/react";
import { TicketArt } from "../../components/Art";
import { Spinner } from "../../components/HomeParts";
import { CodeTiles, JoinForm, JoinPresence } from "../../components/JoinParts";
import { Brand, SoundButton, TopBar } from "../../components/TopBar";
import type { JoinGate } from "../../hooks/room";

/** Desktop invite: room details and the form side by side in one card. */
export function DesktopJoin({ g }: { g: JoinGate }) {
	return (
		<div className="screen screen--join">
			<span className="blob blob--a" aria-hidden />
			<TopBar left={<Brand />} right={<SoundButton />} />
			<main className="screen__scroll join join--wide">
				<motion.div className="join__card" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 26 }}>
					<div className="join__top">
						<TicketArt className="join__art" label="An invite ticket with a room code" />
						<p className="join__lead">{g.missed ? "The rematch started without you. Join back into" : "You're invited to room"}</p>
						<CodeTiles code={g.code} />
						<JoinPresence g={g} />
					</div>
					<JoinForm g={g} spinner={<Spinner />} />
				</motion.div>
			</main>
		</div>
	);
}
