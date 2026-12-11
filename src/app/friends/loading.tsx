export default function FriendsLoading() {
	return (
		<main
			aria-label="Loading connections"
			className="min-h-screen px-4 py-7 text-neutral-200 sm:px-6 sm:py-10"
		>
			<div className="mx-auto w-full max-w-[1480px] animate-pulse">
				<header className="mb-6 border-b border-neutral-800/80 pb-5">
					<div className="mb-5 h-8 w-40 rounded-full bg-neutral-800" />
					<div className="h-10 w-64 rounded-lg bg-neutral-800" />
					<div className="mt-3 h-4 w-80 max-w-full rounded bg-neutral-900" />
				</header>
				<div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
					<aside className="space-y-3 rounded-2xl border border-neutral-800/80 bg-neutral-950/70 p-4">
						<div className="h-5 w-28 rounded bg-neutral-800" />
						<div className="h-10 rounded-lg bg-neutral-900" />
						{Array.from({ length: 5 }, (_, index) => (
							<div key={index} className="h-14 rounded-xl bg-neutral-900/80" />
						))}
					</aside>
					<div className="space-y-5">
						<section className="flex min-h-48 items-center gap-5 rounded-2xl border border-neutral-800/80 bg-neutral-950/70 p-6">
							<div className="h-24 w-24 shrink-0 rounded-2xl bg-neutral-800" />
							<div className="flex-1 space-y-3">
								<div className="h-7 w-52 max-w-full rounded bg-neutral-800" />
								<div className="h-4 w-full max-w-xl rounded bg-neutral-900" />
								<div className="h-9 w-64 max-w-full rounded-lg bg-neutral-900" />
							</div>
						</section>
						<section className="space-y-5 rounded-2xl border border-neutral-800/80 bg-neutral-950/40 p-5">
							<div className="h-6 w-40 rounded bg-neutral-800" />
							<div className="flex gap-3 border-b border-neutral-800 pb-3">
								<div className="h-9 w-28 rounded-lg bg-neutral-900" />
								<div className="h-9 w-28 rounded-lg bg-neutral-900" />
							</div>
							<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
								{Array.from({ length: 8 }, (_, index) => (
									<div key={index} className="aspect-[3/4] rounded-xl bg-neutral-900" />
								))}
							</div>
						</section>
					</div>
				</div>
			</div>
		</main>
	);
}
