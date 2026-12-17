import { authOptions } from "@/lib/auth";
import { getServerSession } from "next-auth";
import Link from "next/link";
import { FaArrowLeft, FaSkullCrossbones } from "react-icons/fa6";
import { GiFootsteps, GiLanternFlame } from "react-icons/gi";

export default async function NotFound() {
	const session = await getServerSession(authOptions);

	return (
		<main className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-12 text-neutral-200 selection:bg-neutral-800/50 selection:text-neutral-200 sm:px-6">
			<div className="relative flex w-full max-w-2xl flex-col items-center overflow-hidden rounded-3xl border border-neutral-800/80 bg-[linear-gradient(150deg,rgba(10,12,15,0.96),rgba(16,24,22,0.92))] p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.55)] sm:p-12">
				<div
					aria-hidden
					className="pointer-events-none absolute -top-24 left-1/2 h-56 w-96 -translate-x-1/2 rounded-full bg-neutral-400/8 blur-3xl"
				/>

				<span className="relative mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-neutral-700 bg-black/40 text-neutral-300">
					<GiLanternFlame className="h-7 w-7 animate-pulse drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]" />
				</span>

				<span className="relative inline-flex items-center rounded-full border border-neutral-700 bg-black/35 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
					Lost in the Fog
				</span>

				<h1 className="relative mt-4 mb-3 flex items-center justify-center gap-2 text-6xl font-black tracking-tight text-neutral-100 sm:gap-4 sm:text-8xl">
					4
					<FaSkullCrossbones className="pb-1 text-neutral-500 sm:pb-2" />4
				</h1>

				<h2 className="relative mb-3 text-2xl font-black uppercase tracking-tight text-neutral-200 sm:text-3xl">
					Dead End
				</h2>

				<p className="relative mb-8 max-w-lg text-sm leading-relaxed text-neutral-400 sm:text-base">
					You&apos;ve wandered too far into the maze. The cosmetics you are looking for
					have been swallowed by the fog, or perhaps you just took a wrong turn.
				</p>

				<div className="relative mb-8 flex w-full flex-col items-center gap-3 rounded-2xl border border-neutral-800 bg-black/30 px-5 py-4 text-xs font-bold uppercase tracking-[0.14em] text-neutral-400 sm:flex-row sm:px-6">
					<GiFootsteps className="h-5 w-5 shrink-0 text-neutral-400" />
					<span className="text-center sm:text-left">
						Survival Tip: Never stray from the path without a lantern.
					</span>
				</div>

				<Link
					href={session ? "/dashboard" : "/"}
					className="group relative inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-neutral-700 bg-black/35 px-8 py-3.5 text-sm font-bold uppercase tracking-[0.14em] text-neutral-100 transition-all duration-300 hover:-translate-y-0.5 hover:border-neutral-500 hover:bg-neutral-900 active:translate-y-0 sm:w-auto"
				>
					<FaArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
					Retreat to Safety
				</Link>
			</div>
		</main>
	);
}
