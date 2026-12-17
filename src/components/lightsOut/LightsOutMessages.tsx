import { formatDuration } from "../../lib/puzzles";

interface LightsOutMessagesProps {
	isWon: boolean;
	moves: number;
	elapsedMs: number;
	saveState: string;
	signedIn: boolean;
}

export function LightsOutMessages({
	isWon,
	moves,
	elapsedMs,
	saveState,
	signedIn,
}: LightsOutMessagesProps) {
	return (
		<>
			{isWon && (
				<div className="animate-win-celebration mb-6 w-full rounded-2xl border border-emerald-500/40 bg-emerald-950/40 p-4 text-center backdrop-blur-sm">
					<p className="text-lg font-bold uppercase tracking-[0.14em] text-emerald-300">
						✓ All Lights On!
					</p>
					<p className="mt-1.5 text-xs font-bold uppercase tracking-[0.14em] text-emerald-300/80">
						{moves} moves in {formatDuration(elapsedMs)}
					</p>
				</div>
			)}

			{isWon && saveState === "saved" && (
				<p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-400">
					Personal best saved to your profile.
				</p>
			)}

			{isWon && saveState === "not-best" && (
				<p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
					Run completed, but it did not beat your personal best.
				</p>
			)}

			{isWon && saveState === "signin" && (
				<p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-400">
					Sign in to save puzzle scores.
				</p>
			)}

			{isWon && saveState === "error" && (
				<p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-red-400">
					Could not save this run.
				</p>
			)}

			{!signedIn && (
				<p className="mt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-600">
					Guest mode active.
				</p>
			)}
		</>
	);
}
