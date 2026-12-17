import { formatDuration } from "../../lib/puzzles";

interface LightsOutStatsProps {
	moves: number;
	visibleDurationMs: number;
	bestScore: { moves: number } | null;
}

export function LightsOutStats({
	moves,
	visibleDurationMs,
	bestScore,
}: LightsOutStatsProps) {
	return (
		<div className="mb-6 grid w-full max-w-75 grid-cols-3 gap-2">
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
					{bestScore ? bestScore.moves : "--"}
				</p>
			</div>
		</div>
	);
}
