export default function Loading() {
	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
			<div className="flex flex-col items-center gap-5 rounded-3xl border border-neutral-800/80 bg-neutral-950/80 px-8 py-7 shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
				<div className="relative flex h-14 w-14 items-center justify-center">
					<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-neutral-500/25" />
					<span className="relative inline-flex h-10 w-10 rounded-full border border-white/20 bg-neutral-200 shadow-[0_0_30px_rgba(255,255,255,0.25)]" />
				</div>
				<p className="animate-pulse text-xs font-semibold uppercase tracking-[0.2em] text-neutral-300">
					Loading
				</p>
			</div>
		</div>
	);
}
