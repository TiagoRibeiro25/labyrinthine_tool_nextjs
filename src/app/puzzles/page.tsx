import { Metadata } from "next";
import Link from "next/link";
import { FaArrowLeft, FaLightbulb, FaPuzzlePiece, FaTrophy } from "react-icons/fa6";

export const metadata: Metadata = {
	title: "Puzzles | Labyrinthine Tool",
	description: "Choose a puzzle to practice.",
};

const puzzleCards = [
	{
		href: "/puzzles/slider-puzzle",
		title: "Slider Puzzle",
		description: "Arrange the numbered tiles in order as fast as you can.",
		icon: FaPuzzlePiece,
		accent: "text-cyan-300",
		ring: "hover:border-cyan-500/40 hover:shadow-[0_18px_50px_rgba(34,211,238,0.08)]",
		iconBg: "border-cyan-500/25 bg-cyan-950/30",
	},
	{
		href: "/puzzles/lights-out",
		title: "Lights Out",
		description: "Toggle adjacent squares until every light is on.",
		icon: FaLightbulb,
		accent: "text-amber-300",
		ring: "hover:border-amber-500/40 hover:shadow-[0_18px_50px_rgba(245,158,11,0.08)]",
		iconBg: "border-amber-500/25 bg-amber-950/30",
	},
	{
		href: "/puzzles/paitings",
		title: "Manor Paintings",
		description: "Log portrait order for the Manor wall puzzle, no memorization needed.",
		icon: FaPuzzlePiece,
		accent: "text-emerald-300",
		ring: "hover:border-emerald-500/40 hover:shadow-[0_18px_50px_rgba(16,185,129,0.08)]",
		iconBg: "border-emerald-500/25 bg-emerald-950/30",
	},
];

export default function PuzzlesPage() {
	return (
		<main className="relative z-10 flex min-h-screen flex-col items-center px-4 py-8 text-neutral-200 selection:bg-neutral-800/50 selection:text-neutral-200 sm:px-6 sm:py-12">
			<div className="mb-6 flex w-full max-w-5xl justify-start sm:mb-8">
				<Link
					href="/"
					className="group inline-flex items-center gap-2 rounded-full border border-neutral-700 bg-black/35 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-300 transition-all duration-300 hover:border-neutral-500 hover:text-neutral-100"
				>
					<FaArrowLeft className="transition-transform group-hover:-translate-x-1" />
					Back to Home
				</Link>
			</div>

			<div className="w-full max-w-5xl rounded-3xl border border-neutral-800/80 bg-[linear-gradient(145deg,rgba(8,11,13,0.95),rgba(20,27,25,0.9))] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-8 lg:p-10">
				<header className="mx-auto max-w-2xl text-center">
					<span className="inline-flex items-center gap-2 rounded-full border border-neutral-700 bg-black/35 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-300 sm:text-xs">
						<FaPuzzlePiece className="h-3.5 w-3.5 text-emerald-300" />
						Practice Tools
					</span>
					<h1 className="mt-4 text-3xl font-black uppercase tracking-tight text-neutral-100 sm:text-5xl">
						Puzzles
					</h1>
					<p className="mt-3 text-sm font-medium tracking-wide text-neutral-400 sm:text-base">
						Train outside runs with dedicated puzzle tools and compare your best results
						on the leaderboards.
					</p>
				</header>

				<div className="mt-8 grid w-full grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
					{puzzleCards.map((card) => {
						const Icon = card.icon;
						return (
							<Link
								key={card.href}
								href={card.href}
								prefetch={true}
								className={`group flex flex-col items-center justify-center gap-3 rounded-2xl border border-neutral-800 bg-black/35 px-6 py-7 text-center text-neutral-100 transition-all duration-300 hover:-translate-y-1 hover:bg-neutral-900/70 ${card.ring}`}
							>
								<span
									className={`flex h-14 w-14 items-center justify-center rounded-2xl border ${card.iconBg}`}
								>
									<Icon
										className={`h-7 w-7 transition-transform duration-300 group-hover:scale-110 ${card.accent}`}
									/>
								</span>
								<span className="text-lg font-black uppercase tracking-[0.12em]">
									{card.title}
								</span>
								<span className="text-xs font-medium leading-relaxed text-neutral-400">
									{card.description}
								</span>
							</Link>
						);
					})}
				</div>

				<Link
					href="/puzzles/leaderboard"
					className="group mt-5 flex w-full items-center justify-center gap-3 rounded-2xl border border-neutral-800 bg-black/30 px-6 py-4 text-neutral-100 transition-all duration-300 hover:border-amber-500/40 hover:bg-neutral-900/70"
				>
					<FaTrophy className="h-5 w-5 text-neutral-400 transition-colors group-hover:text-amber-300" />
					<span className="text-center text-sm font-black uppercase tracking-[0.18em] sm:text-base">
						Puzzle Leaderboards
					</span>
				</Link>
			</div>
		</main>
	);
}
