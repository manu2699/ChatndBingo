import { create } from "zustand";
import { haptic } from "../fx/feedback";
import { errorText, toast } from "./game";

/**
 * Screen state shared by the phone and desktop layouts: which sheet is open,
 * which home tab is showing, and whether an action is in flight.
 */
interface UiState {
	chatOpen: boolean;
	leaveOpen: boolean;
	homeTab: "create" | "join";
	busy: boolean;
}

export const useUi = create<UiState>(() => ({ chatOpen: false, leaveOpen: false, homeTab: "create", busy: false }));

const set = useUi.setState;

export const ui = {
	openChat: () => set({ chatOpen: true }),
	closeChat: () => set({ chatOpen: false }),
	askLeave: () => set({ leaveOpen: true, chatOpen: false }),
	cancelLeave: () => set({ leaveOpen: false }),
	setHomeTab: (homeTab: UiState["homeTab"]) => set({ homeTab }),
	closeAll: () => set({ chatOpen: false, leaveOpen: false })
};

/** Run one room action at a time; failures become a toast and a buzz. */
export const run = async (fn: () => Promise<unknown>) => {
	if (useUi.getState().busy) return;
	set({ busy: true });
	try {
		await fn();
	} catch (err) {
		toast(errorText(err), "error");
		haptic(60);
	} finally {
		set({ busy: false });
	}
};
