"use client";

import Link from "next/link";
import { FaArrowLeft, FaRotateRight, FaTriangleExclamation } from "react-icons/fa6";

export default function Error() {
	return (
		<main className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-12 text-neutral-200 selection:bg-neutral-800/50 selection:text-neutral-200 sm:px-6">
			<div className="relative flex w-full max-w-xl flex-col items-center overflow-hidden rounded-3xl border border-neutral-800/80 bg-[linear-gradient(150deg,rgba(10,12,15,0.96),rgba(28,15,15,0.92))] p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.55)] sm:p-10">
				<div
					aria-hidden
					className="pointer-events-none absolute -top-24 left-1/2 h-48 w-80 -translate-x-1/2 rounded-full bg-red-500/10 blur-3xl"
				/>

				<span className="relative mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-red-800/60 bg-red-950/40 text-red-300">
					<FaTriangleExclamation className="h-5 w-5" />
				</span>

				<span className="relative inline-flex items-center rounded-full border border-red-900/50 bg-red-950/30 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-red-300/90">
					Unexpected Error
				</span>

				<h1 className="relative mt-4 mb-3 text-3xl font-black uppercase tracking-tight text-neutral-100 sm:text-4xl">
					System Failure
				</h1>

				<p className="relative mb-8 max-w-md text-sm leading-relaxed text-neutral-400 sm:text-base">
					We encountered an unexpected error while trying to process your request. The
					server or database might be offline or temporarily unreachable.
				</p>

				<div className="relative flex w-full flex-col items-center justify-center gap-3 sm:flex-row">
					<button
						onClick={() => window.location.reload()}
						className="group inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-red-800/70 bg-red-950/40 px-7 py-3.5 text-sm font-bold uppercase tracking-[0.14em] text-red-200 transition-all duration-300 hover:border-red-500/60 hover:bg-red-900/50 sm:w-auto"
					>
						<FaRotateRight className="h-4 w-4 transition-transform duration-500 group-hover:rotate-180" />
						Try Again
					</button>
					<Link
						href="/"
						className="group inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-neutral-700 bg-black/35 px-7 py-3.5 text-sm font-bold uppercase tracking-[0.14em] text-neutral-100 transition-all duration-300 hover:border-neutral-500 hover:bg-neutral-900 sm:w-auto"
					>
						<FaArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
						Return Home
					</Link>
				</div>
			</div>
		</main>
	);
}
