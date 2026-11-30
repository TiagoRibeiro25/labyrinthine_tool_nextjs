import { LABYRINTHINE_STEAM_STORE_URL } from "@/constants/steam";
import ContactDeveloperInfo from "@/components/ContactDeveloperInfo";
import Link from "next/link";
import { FaArrowLeft } from "react-icons/fa6";
import { LABYRINTHINE_TOOL_GITHUB_URL } from "@/constants/github";

export default function About() {
	return (
		<main className="text-neutral-200 flex flex-col items-center py-5 sm:py-10 px-2 sm:px-5 selection:bg-cyan-400/20 selection:text-cyan-100 overflow-x-hidden">
			<div className="mx-auto w-full max-w-6xl rounded-3xl border border-neutral-800/80 bg-[linear-gradient(145deg,rgba(8,11,13,0.95),rgba(20,27,25,0.9))] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-8 lg:p-10">
				<Link
					href="/"
					className="mb-6 inline-flex items-center gap-2 rounded-full border border-neutral-700 px-4 py-2 text-sm font-semibold text-neutral-300 transition-colors hover:border-neutral-500 hover:text-white"
				>
					<FaArrowLeft className="h-3.5 w-3.5" />
					Back to home
				</Link>
				<h1 className="text-center text-4xl font-bold uppercase leading-[0.95]">
					About Labyrinthine Tool
				</h1>
				<div className="mt-8 space-y-10">
					<section>
						<h2 className="text-xl font-bold text-white">
							A companion for your collection
						</h2>
						<p className="mt-3 text-base leading-relaxed text-neutral-300 sm:text-lg">
							Labyrinthine Tool is a community built companion for{" "}
							<Link
								href={LABYRINTHINE_STEAM_STORE_URL}
								className="text-emerald-400 transition-colors hover:text-emerald-300"
								target="_blank"
								rel="noopener noreferrer"
							>
								Labyrinthine
							</Link>
							. Track your in game cosmetics, keep tabs on your collection, compare
							progress with friends, and practice puzzles between runs.
						</p>
					</section>

					<section>
						<h2 className="text-xl font-bold text-white">How to get started</h2>
						<ol className="mt-4 grid gap-3 sm:grid-cols-3">
							<li className="rounded-2xl border border-neutral-800 bg-neutral-900/45 p-4">
								<p className="font-semibold text-emerald-300">1. Explore</p>
								<p className="mt-2 text-sm leading-relaxed text-neutral-400">
									Browse cosmetics and puzzle tools without an account.
								</p>
							</li>
							<li className="rounded-2xl border border-neutral-800 bg-neutral-900/45 p-4">
								<p className="font-semibold text-emerald-300">2. Save your progress</p>
								<p className="mt-2 text-sm leading-relaxed text-neutral-400">
									<Link
										className="text-neutral-200 underline hover:text-emerald-300"
										href="/signup"
									>
										Create an account
									</Link>{" "}
									to save your unlocked cosmetics to your profile.
								</p>
							</li>
							<li className="rounded-2xl border border-neutral-800 bg-neutral-900/45 p-4">
								<p className="font-semibold text-emerald-300">3. Team up</p>
								<p className="mt-2 text-sm leading-relaxed text-neutral-400">
									Add friends to compare collections, then use the activity feed and
									leaderboards to follow progress.
								</p>
							</li>
						</ol>
						<div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
							<Link
								className="rounded-full border border-neutral-700 px-4 py-2 text-neutral-200 transition-colors hover:border-emerald-500/60 hover:text-emerald-300"
								href="/cosmetics"
							>
								Explore cosmetics
							</Link>
							<Link
								className="rounded-full border border-neutral-700 px-4 py-2 text-neutral-200 transition-colors hover:border-emerald-500/60 hover:text-emerald-300"
								href="/puzzles"
							>
								Try the puzzles
							</Link>
						</div>
					</section>

					<section className="rounded-2xl border border-neutral-800 bg-neutral-900/35 p-5 sm:p-6">
						<h2 className="text-xl font-bold text-white">Contribute</h2>
						<p className="mt-3 leading-relaxed text-neutral-300">
							Found a bug or have an idea? Contributions are welcome. Check the project
							README for local setup instructions, then open an issue or submit a pull
							request on{" "}
							<a
								href={LABYRINTHINE_TOOL_GITHUB_URL}
								className="text-emerald-400 transition-colors hover:text-emerald-300"
								target="_blank"
								rel="noopener noreferrer"
							>
								GitHub
							</a>
							.
						</p>
					</section>

					<footer className="border-t border-neutral-800 pt-2">
						<ContactDeveloperInfo />
					</footer>
				</div>
			</div>
		</main>
	);
}
