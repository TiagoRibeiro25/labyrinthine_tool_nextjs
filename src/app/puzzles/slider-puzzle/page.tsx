import SliderPuzzle from "@/components/SliderPuzzle";
import { Metadata } from "next";
import Link from "next/link";
import { FaArrowLeft } from "react-icons/fa6";

export const metadata: Metadata = {
	title: "Slider Puzzle | Labyrinthine Tool",
	description: "Practice the Labyrinthine slider puzzle.",
};

export default function SliderPuzzlePage() {
	return (
		<main className="relative z-10 flex min-h-screen flex-col items-center px-4 py-8 text-neutral-200 selection:bg-neutral-800/50 selection:text-neutral-200 sm:px-6 sm:py-12">
			<div className="flex w-full max-w-4xl flex-col items-center gap-6">
				<div className="flex w-full justify-start">
					<Link
						href="/puzzles"
						className="group inline-flex items-center gap-2 rounded-full border border-neutral-700 bg-black/35 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-300 transition-all duration-300 hover:border-neutral-500 hover:text-neutral-100"
					>
						<FaArrowLeft className="transition-transform group-hover:-translate-x-1" />
						Back to Puzzles
					</Link>
				</div>

				<div className="w-full max-w-2xl text-center">
					<span className="inline-flex items-center rounded-full border border-cyan-700/40 bg-cyan-950/30 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-200/90 sm:text-xs">
						Tile Puzzle
					</span>
					<h1 className="mt-4 text-3xl font-black uppercase tracking-tight text-neutral-100 sm:text-5xl">
						Slider Puzzle
					</h1>
					<p className="mx-auto mt-3 max-w-xl text-sm font-medium leading-relaxed tracking-wide text-neutral-400 sm:text-base">
						Practice your puzzle-solving skills for Labyrinthine. Arrange the tiles in
						numerical order from 1 to 8, with the empty space at the end.
					</p>
				</div>

				<SliderPuzzle />
			</div>
		</main>
	);
}
