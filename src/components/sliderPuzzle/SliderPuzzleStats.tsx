import { formatDuration } from "../../lib/puzzles";

interface SliderPuzzleStatsProps {
	moves: number;
	isSolved: boolean;
	isPlaying: boolean;
	visibleDurationMs: number;
	bestScore: { moves: number } | null;
}

export function SliderPuzzleStats({
	moves,
	isSolved,
	isPlaying,
	visibleDurationMs,
	bestScore,
}: SliderPuzzleStatsProps) {
	return (
		<div className="mb-5 grid w-full max-w-xs grid-cols-3 gap-2 sm:max-w-sm">
			<div className="rounded-xl border border-neutral-800 bg-black/30 px-3 py-2.5 text-center">
				<p className="text-[9px] font-bold uppercase tracking-[0.14em] text-neutral-500">
					Moves
				</p>
				<p className="mt-0.5 font-mono text-base font-bold text-neutral-100">{moves}</p>
			</div>
			<div className="rounded-xl border border-neutral-800 bg-black/30 px-3 py-2.5 text-center">
				<p className="text-[9px] font-bold uppercase tracking-[0.14em] text-neutral-500">
					Time
				</p>
				<p className="mt-0.5 font-mono text-base font-bold text-neutral-100">
					{formatDuration(visibleDurationMs)}
				</p>
			</div>
			<div className="rounded-xl border border-neutral-800 bg-black/30 px-3 py-2.5 text-center">
				<p className="text-[9px] font-bold uppercase tracking-[0.14em] text-neutral-500">
					Best
				</p>
				<p className="mt-0.5 font-mono text-base font-bold text-neutral-100">
					{bestScore ? `${bestScore.moves}` : "--"}
				</p>
			</div>
			<div className="col-span-3 flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em]">
				<span
					className={`h-1.5 w-1.5 rounded-full ${
						isSolved && moves > 0
							? "bg-emerald-400"
							: isPlaying
								? "animate-pulse bg-amber-400"
								: "bg-neutral-600"
					}`}
				/>
				<span
					className={
						isSolved && moves > 0
							? "text-emerald-300"
							: isPlaying
								? "text-amber-300"
								: "text-neutral-500"
					}
				>
					{isSolved && moves > 0 ? "Solved!" : isPlaying ? "Playing" : "Waiting"}
				</span>
			</div>
		</div>
	);
}
