import { motion } from "motion/react";
import { CardArt, TicketArt } from "../../components/Art";
import { CreateFields, JoinFields, Rejoin, Spinner } from "../../components/HomeParts";
import { Brand, SoundButton, TopBar } from "../../components/TopBar";
import { useCreateForm, useJoinForm } from "../../hooks/home";

const card = (i: number) => ({
	initial: { opacity: 0, y: 24 },
	animate: { opacity: 1, y: 0 },
	transition: { delay: 0.08 * i, type: "spring" as const, stiffness: 300, damping: 26 }
});

/** Desktop home: both forms side by side, since there's room for them. */
export function DesktopHome() {
	const create = useCreateForm();
	const join = useJoinForm();
	return (
		<div className="screen screen--home">
			<span className="blob blob--a" aria-hidden />
			<span className="blob blob--b" aria-hidden />
			<TopBar left={<Brand />} right={<SoundButton />} />
			<main className="screen__scroll home home--wide">
				<div className="home__top">
					<div className="home__intro">
						<h1>Bingo night, with friends</h1>
						<p>Make a room, share the code, chat while you play.</p>
					</div>
					<Rejoin compact />
				</div>
				<div className="home__cards">
					<motion.form className="card form" onSubmit={create.submit} {...card(0)}>
						<div className="form__head">
							<div>
								<span className="eyebrow">START A GAME</span>
								<h2>Create a room</h2>
							</div>
							<CardArt className="form__art" />
						</div>
						<CreateFields f={create} />
						<button type="submit" className="btn btn--primary" disabled={!create.ok || create.busy}>
							{create.busy ? <Spinner /> : "Create room"}
						</button>
					</motion.form>
					<motion.form className="card form" onSubmit={join.submit} {...card(1)}>
						<div className="form__head">
							<div>
								<span className="eyebrow">GOT A CODE?</span>
								<h2>Join a room</h2>
							</div>
							<TicketArt className="form__art" />
						</div>
						<JoinFields f={join} />
						<button type="submit" className="btn btn--primary" disabled={!join.ok || join.busy}>
							{join.busy ? <Spinner /> : "Find room"}
						</button>
					</motion.form>
				</div>
			</main>
		</div>
	);
}
