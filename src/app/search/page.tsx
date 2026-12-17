"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FaArrowLeft, FaMagnifyingGlass } from "react-icons/fa6";
import { useDebounce } from "use-debounce";
import { useApi } from "../../hooks/useApi";
import { getUserAvatarUrl } from "../../lib/avatar";

interface UserResult {
	id: string;
	username: string;
	profilePictureId: string | null;
	steamAvatarUrl: string | null;
	useSteamAvatar: boolean;
	discordAvatarUrl: string | null;
	useDiscordAvatar: boolean;
	isAdministrator: boolean;
}

export default function SearchPage() {
	const [searchQuery, setSearchQuery] = useState<string>("");
	const { data, loading, error, execute, setData: setResults } = useApi<UserResult[]>();
	const results = data || [];

	// Debounce the search query so we don't spam the API on every keystroke
	const [debouncedQuery] = useDebounce(searchQuery, 400);

	useEffect(() => {
		if (!debouncedQuery.trim() || debouncedQuery.trim().length < 3) {
			setResults([]);
			return;
		}

		execute(`/api/search?q=${encodeURIComponent(debouncedQuery)}`, {
			cacheTtlMs: 15_000,
		}).catch(() => {
			setResults([]);
		});
	}, [debouncedQuery, execute, setResults]);

	return (
		<main className="min-h-screen text-neutral-200 flex flex-col items-center py-8 sm:py-12 px-4 sm:px-6 relative z-10 selection:bg-neutral-800/50 selection:text-neutral-200">
			<div className="w-full max-w-4xl rounded-3xl bg-[linear-gradient(145deg,rgba(8,11,13,0.95),rgba(18,24,29,0.9))] backdrop-blur-md border border-neutral-800/80 shadow-[0_24px_80px_rgba(0,0,0,0.45)] relative p-4 sm:p-6 lg:p-8 flex flex-col">
				<div className="mb-6">
					<Link
						href="/dashboard"
						className="group inline-flex items-center gap-2 rounded-full border border-neutral-700 bg-black/35 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-300 transition-colors hover:border-neutral-500 hover:text-neutral-100"
					>
						<FaArrowLeft className="transition-transform group-hover:-translate-x-0.5" />
						Return to Safehouse
					</Link>
				</div>

				<div className="mb-8 text-center sm:text-left border-b border-neutral-800/80 pb-6">
					<h1 className="text-3xl sm:text-5xl font-black tracking-tight text-neutral-100 uppercase mb-2">
						Find Survivors
					</h1>
					<p className="text-sm text-neutral-400 font-medium tracking-wide">
						Search the fog for other players and view their cosmetic collections.
					</p>
				</div>

				<div className="relative mb-8">
					<div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
						<FaMagnifyingGlass className="text-neutral-500 w-5 h-5" />
					</div>
					<input
						type="text"
						placeholder="Type a username..."
						value={searchQuery}
						onChange={(e) => setSearchQuery(e.target.value)}
						className="w-full rounded-2xl border border-neutral-800 bg-neutral-950/70 py-4 pl-12 pr-4 font-medium tracking-wide text-neutral-100 shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)] transition-all placeholder:text-neutral-600 focus:border-neutral-500 focus:bg-neutral-900/80 focus:outline-none focus:ring-2 focus:ring-neutral-500/15"
						autoFocus
					/>
				</div>

				<div className="flex-1 min-h-75">
					{loading && (
						<div className="flex h-full w-full flex-col items-center justify-center space-y-4 py-12">
							<span className="relative flex h-4 w-4">
								<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-neutral-400 opacity-75"></span>
								<span className="relative inline-flex h-4 w-4 rounded-full bg-neutral-300"></span>
							</span>
							<span className="text-xs font-bold uppercase tracking-[0.16em] text-neutral-500">
								Scanning the maze...
							</span>
						</div>
					)}

					{error && !loading && (
						<div className="w-full rounded-2xl border border-red-900/60 bg-red-950/30 px-4 py-6 text-center text-sm font-bold uppercase tracking-[0.14em] text-red-400">
							{error}
						</div>
					)}

					{!loading && !error && results.length === 0 && debouncedQuery && (
						<div className="w-full rounded-2xl border border-dashed border-neutral-800 bg-black/20 py-12 text-center">
							<p className="font-medium italic text-neutral-500">
								No survivors found matching &quot;
								{debouncedQuery}&quot;.
							</p>
						</div>
					)}

					{!loading && results.length > 0 && (
						<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
							{results.map((user) => (
								<Link
									key={user.id}
									href={`/profile/${user.username}`}
									className="group flex items-center gap-4 rounded-2xl border border-neutral-800 bg-black/30 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-neutral-600 hover:bg-neutral-900/60"
								>
									<div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-neutral-700 bg-neutral-950 shadow-md">
										<Image
											src={getUserAvatarUrl(user)}
											alt={user.username}
											fill
											className="object-cover transition-transform duration-500 group-hover:scale-110"
											sizes="200px"
										/>
									</div>
									<div className="flex min-w-0 flex-col">
										<div className="flex items-center gap-2">
											<span className="truncate font-bold text-neutral-200 transition-colors group-hover:text-white">
												{user.username}
											</span>
											{user.isAdministrator && (
												<span className="shrink-0 rounded-full border border-red-900/50 bg-red-950/50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-red-400">
													Admin
												</span>
											)}
										</div>
										<span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500 transition-colors group-hover:text-neutral-400">
											View Profile &rarr;
										</span>
									</div>
								</Link>
							))}
						</div>
					)}
				</div>
			</div>
		</main>
	);
}
