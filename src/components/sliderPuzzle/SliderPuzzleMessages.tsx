import { formatDuration } from "../../lib/puzzles";

interface SliderPuzzleMessagesProps {
	isSolved: boolean;
	moves: number;
	elapsedMs: number;
	saveState: string;
	signedIn: boolean;
	isPlaying: boolean;
}

export function SliderPuzzleMessages({
	isSolved,
	moves,
	elapsedMs,
	saveState,
	signedIn,
	isPlaying,
}: SliderPuzzleMessagesProps) {
	return (
		<>
			{isSolved && moves > 0 && (
				<div className="animate-solve-flash mt-6 w-full rounded-2xl border border-emerald-500/40 bg-emerald-950/40 p-4 text-center backdrop-blur-sm">
					<p className="font-bold tracking-wide text-emerald-300">✓ Puzzle Solved!</p>
					<p className="mt-1 text-sm font-medium text-emerald-300/80">
						{moves} moves in {formatDuration(elapsedMs)}
					</p>
				</div>
			)}

			{!isSolved && saveState === "saving" && (
				<p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
					Saving run...
				</p>
			)}

			{isSolved && saveState === "saved" && (
				<p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-400">
					Personal best saved to your profile.
				</p>
			)}

			{isSolved && saveState === "not-best" && (
				<p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
					Run completed, but it did not beat your personal best.
				</p>
			)}

			{isSolved && saveState === "signin" && (
				<p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-400">
					Sign in to save puzzle scores.
				</p>
			)}

			{isSolved && saveState === "error" && (
				<p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-red-400">
					Could not save this run.
				</p>
			)}

			{!signedIn && (
				<p className="mt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-600">
					Guest mode active.
				</p>
			)}

			{isPlaying && (
				<p className="mt-3 text-center text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-500">
					💡 Tip: Use arrow keys to move, or click tiles
				</p>
			)}
		</>
	);
}
