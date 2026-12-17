import Link from "next/link";
import { FaArrowLeft } from "react-icons/fa6";
import LightsOut from "../../../components/LightsOut";
import { Metadata } from "next";

export const metadata: Metadata = {
	title: "Lights Out | Labyrinthine Tool",
	description: "Practice the Labyrinthine Lights Out puzzle.",
};

export default function LightsOutPage() {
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

				<div className="w-full max-w-xl text-center">
					<span className="inline-flex items-center rounded-full border border-amber-700/50 bg-amber-950/30 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-200/90 sm:text-xs">
						Frequency Puzzle
					</span>
					<h1 className="mt-4 text-3xl font-black uppercase tracking-tight text-neutral-100 sm:text-5xl">
						Lights Out
					</h1>
				</div>

				<div className="flex w-full justify-center">
					<LightsOut />
				</div>
			</div>
		</main>
	);
}
