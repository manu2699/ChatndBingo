import { useSyncExternalStore } from "react";

/** Wide screens get the side panel (players and chat) instead of the bottom chat bar. */
export const WIDE_QUERY = "(min-width: 960px)";

const query = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(WIDE_QUERY) : null);

export const useWide = () =>
	useSyncExternalStore(
		(cb) => {
			const q = query();
			q?.addEventListener("change", cb);
			return () => q?.removeEventListener("change", cb);
		},
		() => query()?.matches ?? false,
		() => false
	);
