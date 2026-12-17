"use client";

import { useSliderPuzzle } from "../hooks/useSliderPuzzle";
import { SliderPuzzleGrid } from "./sliderPuzzle/SliderPuzzleGrid";
import { SliderPuzzleMessages } from "./sliderPuzzle/SliderPuzzleMessages";
import { SliderPuzzleStats } from "./sliderPuzzle/SliderPuzzleStats";

export default function SliderPuzzle() {
	const {
		tiles,
		isSolved,
		moves,
		isPlaying,
		animatingTiles,
		bestScore,
		signedIn,
		saveState,
		visibleDurationMs,
		elapsedMs,
		handleTileClick,
		handleShuffle,
	} = useSliderPuzzle();

	return (
		<div className="mx-auto flex w-full max-w-md flex-col items-center rounded-3xl border border-neutral-800/80 bg-[linear-gradient(145deg,rgba(8,11,13,0.95),rgba(20,27,25,0.9))] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-7">
			<span className="inline-flex items-center rounded-full border border-cyan-700/40 bg-cyan-950/30 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-200/90">
				Slide &amp; Solve
			</span>

			<h2
				className={`mt-4 mb-5 text-2xl font-black uppercase tracking-tight text-neutral-100 sm:text-3xl ${
					isSolved ? "animate-title-glow" : ""
				}`}
			>
				Slider Puzzle
			</h2>

			<SliderPuzzleStats
				moves={moves}
				isSolved={isSolved}
				isPlaying={isPlaying}
				visibleDurationMs={visibleDurationMs}
				bestScore={bestScore}
			/>

			<SliderPuzzleGrid
				tiles={tiles}
				animatingTiles={animatingTiles}
				isPlaying={isPlaying}
				isSolved={isSolved}
				onTileClick={handleTileClick}
			/>

			<button
				onClick={handleShuffle}
				className="mt-8 w-full cursor-pointer rounded-full border border-neutral-700 bg-black/35 px-8 py-3 font-bold uppercase tracking-[0.14em] text-neutral-100 transition-all duration-300 hover:-translate-y-0.5 hover:border-neutral-500 hover:bg-neutral-900 active:translate-y-0"
			>
				{isPlaying ? "Restart Puzzle" : "Start Practice"}
			</button>

			<SliderPuzzleMessages
				isSolved={isSolved}
				moves={moves}
				elapsedMs={elapsedMs}
				saveState={saveState}
				signedIn={signedIn}
				isPlaying={isPlaying}
			/>
		</div>
	);
}
