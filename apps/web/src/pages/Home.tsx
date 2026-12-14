import { useWide } from "../lib/layout";
import { DesktopHome } from "../screens/desktop/DesktopHome";
import { MobileHome } from "../screens/mobile/MobileHome";

export function Home() {
	return useWide() ? <DesktopHome /> : <MobileHome />;
}
