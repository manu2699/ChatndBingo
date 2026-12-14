import { AnimatePresence, motion } from "motion/react";
import { CardArt } from "../../components/Art";
import { CreateFields, JoinFields, Rejoin, Spinner, Tabs } from "../../components/HomeParts";
import { Brand, SoundButton, TopBar } from "../../components/TopBar";
import { useCreateForm, useJoinForm } from "../../hooks/home";
import { ui, useUi } from "../../state/ui";

/** Phone home: one form at a time behind tabs, main button pinned in thumb reach. */
export function MobileHome() {
	const tab = useUi((s) => s.homeTab);
	const create = useCreateForm();
	const join = useJoinForm();
	const isCreate = tab === "create";
	const form = isCreate ? create : join;
	return (
		<div className="screen screen--home">
			<span className="blob blob--a" aria-hidden />
			<span className="blob blob--b" aria-hidden />
			<TopBar left={<Brand />} right={<SoundButton />} />
			<main className="screen__scroll home">
				<Rejoin />
				<section className="home__hero">
					<div className="home__intro">
						<h1>Bingo night, from your phone</h1>
						<p>Make a room, share the code, chat while you play.</p>
					</div>
					<CardArt className="home__art" label="A bingo card with chat bubbles" />
				</section>
				<Tabs
					label="Create or join"
					value={tab}
					onChange={ui.setHomeTab}
					options={[
						{ id: "create", label: "Create room" },
						{ id: "join", label: "Join with code" }
					]}
				/>
				<AnimatePresence mode="wait" initial={false}>
					<motion.form
						key={tab}
						id="tabpanel"
						role="tabpanel"
						aria-labelledby={`tab-${tab}`}
						className="card form"
						onSubmit={form.submit}
						initial={{ opacity: 0, x: isCreate ? -24 : 24 }}
						animate={{ opacity: 1, x: 0 }}
						exit={{ opacity: 0, x: isCreate ? 24 : -24 }}
						transition={{ duration: 0.18, ease: "easeOut" }}>
						{isCreate ? <CreateFields f={create} /> : <JoinFields f={join} />}
					</motion.form>
				</AnimatePresence>
			</main>
			<footer className="screen__foot">
				<button type="button" className="btn btn--primary btn--block" disabled={!form.ok || form.busy} onClick={() => void form.submit()}>
					{form.busy ? <Spinner /> : isCreate ? "Create room" : "Find room"}
				</button>
				<p className="screen__note">Got an invite link? Open it and you land in the room.</p>
			</footer>
		</div>
	);
}
