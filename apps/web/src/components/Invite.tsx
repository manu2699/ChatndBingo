import { useState } from "react";
import { play } from "../fx/feedback";
import { toast } from "../state/game";
import { CheckIcon, CopyIcon, ShareIcon } from "./icons";

const canShare = () => typeof navigator !== "undefined" && "share" in navigator;

/** Copy and share buttons for a room's invite link. */
export function InviteButtons({ code }: { code: string }) {
	const [copied, setCopied] = useState(false);
	const link = `${location.origin}/room/${code}`;

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(link);
			setCopied(true);
			play("pop");
			toast("Invite link copied", "good");
			setTimeout(() => setCopied(false), 1600);
		} catch {
			toast(`Copy this link: ${link}`);
		}
	};

	const share = async () => {
		try {
			await navigator.share({ title: "Join my Bingo room", text: `Room ${code}`, url: link });
		} catch {
			/* dismissed */
		}
	};

	return (
		<>
			<button type="button" className={`square-btn${copied ? " square-btn--done" : ""}`} onClick={copy} aria-label="Copy invite link">
				{copied ? <CheckIcon width={18} height={18} /> : <CopyIcon width={18} height={18} />}
			</button>
			{canShare() && (
				<button type="button" className="square-btn square-btn--dark" onClick={share} aria-label="Share invite link">
					<ShareIcon width={18} height={18} />
				</button>
			)}
		</>
	);
}
