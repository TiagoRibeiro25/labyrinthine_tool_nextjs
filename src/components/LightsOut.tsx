"use client";

import { FaArrowRotateRight } from "react-icons/fa6";
import { useLightsOut } from "../hooks/useLightsOut";
import { LightsOutBoard } from "./lightsOut/LightsOutBoard";
import { LightsOutMessages } from "./lightsOut/LightsOutMessages";
import { LightsOutStats } from "./lightsOut/LightsOutStats";

export default function LightsOut() {
	const {
		board,
		isWon,
		moves,
		animatingCells,
		bestScore,
		signedIn,
		saveState,
		visibleDurationMs,
		elapsedMs,
		handleCellClick,
		startNewGame,
	} = useLightsOut();

	return (
		<div className="flex w-full max-w-lg flex-col items-center justify-center rounded-3xl border border-neutral-800/80 bg-[linear-gradient(145deg,rgba(8,11,13,0.95),rgba(20,27,25,0.9))] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-7">
			<span className="inline-flex items-center rounded-full border border-amber-700/50 bg-amber-950/30 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-amber-200/90">
				Lights Out
			</span>

			<h2 className="mt-4 mb-3 text-2xl font-black uppercase tracking-tight text-neutral-100 sm:text-3xl">
				Lights Out
			</h2>

			<p className="mb-6 max-w-sm text-center text-sm leading-relaxed text-neutral-400">
				Click a square to toggle it and its adjacent squares. Goal: Light up all squares!
			</p>

			<LightsOutStats
				moves={moves}
				visibleDurationMs={visibleDurationMs}
				bestScore={bestScore}
			/>

			<LightsOutBoard
				board={board}
				animatingCells={animatingCells}
				isWon={isWon}
				onCellClick={handleCellClick}
			/>

			<button
				onClick={startNewGame}
				className="group mb-6 inline-flex cursor-pointer items-center justify-center gap-3 rounded-full border border-neutral-700 bg-black/35 px-8 py-3 text-sm font-bold uppercase tracking-[0.14em] text-neutral-100 transition-all duration-300 hover:-translate-y-0.5 hover:border-neutral-500 hover:bg-neutral-900"
			>
				<FaArrowRotateRight className="transition-transform duration-500 group-hover:rotate-180" />
				{isWon ? "Play Again" : "Reset Puzzle"}
			</button>

			<LightsOutMessages
				isWon={isWon}
				moves={moves}
				elapsedMs={elapsedMs}
				saveState={saveState}
				signedIn={signedIn}
			/>
		</div>
	);
}
