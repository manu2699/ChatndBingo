import { MotionConfig } from "motion/react";
import { useEffect } from "react";
import { BrowserRouter, Route, Routes } from "react-router";
import { ConnectionPill } from "./components/ConnectionPill";
import { Confetti } from "./components/Confetti";
import { Toasts } from "./components/Toasts";
import { Home } from "./pages/Home";
import { RoomPage } from "./pages/Room";
import { connect } from "./state/game";

export function App() {
	useEffect(() => connect(), []);
	return (
		// Motion follows the device's reduced-motion setting.
		<MotionConfig reducedMotion="user">
		<BrowserRouter>
			<ConnectionPill />
			<Routes>
				<Route path="/" element={<Home />} />
				<Route path="/room/:code" element={<RoomPage />} />
				<Route path="*" element={<Home />} />
			</Routes>
			<Toasts />
			<Confetti />
		</BrowserRouter>
		</MotionConfig>
	);
}
