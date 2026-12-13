"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
	FaArrowLeft,
	FaArrowUpRightFromSquare,
	FaDiscord,
	FaMagnifyingGlass,
	FaShirt,
	FaSteam,
	FaUserGroup,
} from "react-icons/fa6";
import { useDebounce } from "use-debounce";
import { categories, type CosmeticItem } from "../../lib/cosmetics";
import { getUserAvatarUrl } from "../../lib/avatar";
import { type FriendUser } from "../../lib/friends";
import ManageFriendButton from "../profile/ManageFriendButton";
import MissingCosmeticsList from "../profile/MissingCosmeticsList";
import OwnedCosmeticsList from "../profile/OwnedCosmeticsList";

interface FriendProfile {
	id: string;
	user: FriendUser;
	cosmeticIds: number[];
}

interface FriendRequest {
	id: string;
	user: FriendUser;
}

interface ConnectionsWorkspaceProps {
	friends: FriendProfile[];
	receivedRequests: FriendRequest[];
	sentRequests: FriendRequest[];
	totalCosmetics: number;
}

function getCosmeticsByOwnership(
	cosmeticIds: Set<number>,
	owned: boolean
): Record<string, CosmeticItem[]> {
	return Object.fromEntries(
		Object.entries(categories)
			.map(([categoryName, items]) => [
				categoryName,
				items.filter((item) => cosmeticIds.has(item.id) === owned),
			])
			.filter(([, items]) => items.length > 0)
	);
}

function FriendListItem({
	friend,
	selected,
	onSelect,
}: {
	friend: FriendProfile;
	selected: boolean;
	onSelect: () => void;
}) {
	return (
		<div
			className={`flex items-center gap-1 rounded-xl border transition-colors ${
				selected
					? "border-cyan-400/40 bg-cyan-400/10"
					: "border-transparent hover:border-neutral-800 hover:bg-neutral-900/70"
			}`}
		>
			<button
				type="button"
				onClick={onSelect}
				aria-pressed={selected}
				className="flex min-w-0 flex-1 items-center gap-3 p-2.5 text-left"
			>
				<span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-neutral-700 bg-neutral-950">
					<Image
						src={getUserAvatarUrl(friend.user)}
						alt=""
						fill
						sizes="40px"
						className="object-cover"
					/>
				</span>
				<span className="min-w-0 flex-1">
					<span className="block truncate text-sm font-bold text-neutral-100">
						{friend.user.username}
					</span>
					<span className="mt-0.5 block truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
						{friend.user.isAdministrator ? "Administrator" : "Friend"}
					</span>
				</span>
			</button>
			<div className="pr-1.5">
				<ManageFriendButton requestId={friend.id} action="remove" />
			</div>
		</div>
	);
}

function RequestRow({
	request,
	type,
}: {
	request: FriendRequest;
	type: "received" | "sent";
}) {
	return (
		<div className="flex items-center gap-2 rounded-lg border border-neutral-800/80 bg-neutral-950/40 p-2">
			<span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-md bg-neutral-950">
				<Image
					src={getUserAvatarUrl(request.user)}
					alt=""
					fill
					sizes="32px"
					className="object-cover"
				/>
			</span>
			<span className="min-w-0 flex-1 truncate text-xs font-semibold text-neutral-300">
				{request.user.username}
			</span>
			{type === "received" ? (
				<div className="flex shrink-0 gap-1">
					<ManageFriendButton requestId={request.id} action="accept" />
					<ManageFriendButton requestId={request.id} action="reject" />
				</div>
			) : (
				<ManageFriendButton requestId={request.id} action="remove" label="Cancel" />
			)}
		</div>
	);
}

export default function ConnectionsWorkspace({
	friends,
	receivedRequests,
	sentRequests,
	totalCosmetics,
}: ConnectionsWorkspaceProps) {
	const [selectedId, setSelectedId] = useState(friends[0]?.id ?? "");
	const [activeTab, setActiveTab] = useState<"missing" | "owned">("missing");
	const [searchQuery, setSearchQuery] = useState("");
	const [debouncedSearchQuery] = useDebounce(searchQuery, 300);
	const selectedFriend =
		friends.find((friend) => friend.id === selectedId) ?? friends[0] ?? null;
	const visibleFriends = useMemo(() => {
		const query = debouncedSearchQuery.trim().toLowerCase();
		return query
			? friends.filter((friend) => friend.user.username.toLowerCase().includes(query))
			: friends;
	}, [debouncedSearchQuery, friends]);
	const ownedIds = useMemo(
		() => new Set(selectedFriend?.cosmeticIds ?? []),
		[selectedFriend]
	);
	const ownedByCategory = useMemo(
		() => getCosmeticsByOwnership(ownedIds, true),
		[ownedIds]
	);
	const missingByCategory = useMemo(
		() => getCosmeticsByOwnership(ownedIds, false),
		[ownedIds]
	);
	const ownedCount = Object.values(ownedByCategory).reduce(
		(total, items) => total + items.length,
		0
	);
	const missingCount = Math.max(totalCosmetics - ownedCount, 0);

	return (
		<main className="relative z-10 min-h-screen px-4 py-7 text-neutral-200 selection:bg-cyan-800/50 selection:text-neutral-100 sm:px-6 sm:py-10">
			<div className="mx-auto w-full max-w-370">
				<header className="mb-6 flex flex-col gap-4 border-b border-neutral-800/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<Link
							href="/dashboard"
							prefetch={true}
							className="mb-5 inline-flex items-center gap-2 rounded-full border border-neutral-700 bg-black/35 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-300 transition-colors hover:border-neutral-500 hover:text-white"
						>
							<FaArrowLeft className="h-3 w-3" />
							Return to Safehouse
						</Link>
						<h1 className="flex items-center gap-3 text-3xl font-black uppercase tracking-tight text-neutral-100 sm:text-4xl">
							<FaUserGroup className="text-cyan-300" />
							Connections
						</h1>
						<p className="mt-2 text-sm text-neutral-400">
							Your crew, their profiles, and the cosmetics they collect.
						</p>
					</div>
					<Link
						href="/search"
						className="inline-flex w-fit items-center justify-center rounded-full border border-cyan-300/30 bg-cyan-300/10 px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-100 transition-colors hover:border-cyan-200/60 hover:bg-cyan-300/15"
					>
						Find Players
					</Link>
				</header>

				<div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
					<aside className="h-fit max-h-[70vh] overflow-y-auto rounded-2xl border border-neutral-800/80 bg-neutral-950/70 p-3 shadow-[0_20px_60px_rgba(0,0,0,0.35)] lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)]">
						<div className="flex items-center justify-between px-2 py-2">
							<div>
								<h2 className="text-xs font-bold uppercase tracking-[0.16em] text-neutral-100">
									Friends
								</h2>
								<p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-neutral-500">
									{friends.length} connected
								</p>
							</div>
							<span className="rounded-full border border-neutral-800 bg-neutral-900 px-2.5 py-1 text-[10px] font-bold text-neutral-400">
								{friends.length}
							</span>
						</div>
						<label className="relative mt-2 block">
							<FaMagnifyingGlass className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
							<input
								value={searchQuery}
								onChange={(event) => setSearchQuery(event.target.value)}
								placeholder="Find a friend"
								aria-label="Find a friend"
								className="w-full rounded-lg border border-neutral-800 bg-black/40 py-2.5 pl-9 pr-3 text-xs text-neutral-100 outline-none placeholder:text-neutral-600 focus:border-cyan-400/50"
							/>
						</label>

						<div className="mt-3 space-y-1 pr-1">
							{visibleFriends.length > 0 ? (
								visibleFriends.map((friend) => (
									<FriendListItem
										key={friend.id}
										friend={friend}
										selected={selectedFriend?.id === friend.id}
										onSelect={() => setSelectedId(friend.id)}
									/>
								))
							) : (
								<p className="px-2 py-5 text-center text-xs text-neutral-500">
									{friends.length
										? "No friends match that search."
										: "Your friend list is empty."}
								</p>
							)}
						</div>

						{receivedRequests.length > 0 && (
							<section className="mt-4 border-t border-neutral-800 pt-3">
								<h3 className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300">
									Invitations ({receivedRequests.length})
								</h3>
								<div className="space-y-1.5">
									{receivedRequests.map((request) => (
										<RequestRow key={request.id} request={request} type="received" />
									))}
								</div>
							</section>
						)}

						{sentRequests.length > 0 && (
							<section className="mt-4 border-t border-neutral-800 pt-3">
								<h3 className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
									Sent ({sentRequests.length})
								</h3>
								<div className="space-y-1.5">
									{sentRequests.map((request) => (
										<RequestRow key={request.id} request={request} type="sent" />
									))}
								</div>
							</section>
						)}
					</aside>

					<div className="min-w-0 space-y-5">
						{selectedFriend ? (
							<>
								<section className="relative overflow-hidden rounded-2xl border border-neutral-800/80 bg-[linear-gradient(120deg,rgba(11,25,30,0.96),rgba(12,15,20,0.96)_55%,rgba(27,18,24,0.9))] p-5 shadow-[0_20px_60px_rgba(0,0,0,0.35)] sm:p-7">
									<div className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full bg-cyan-400/10 blur-3xl" />
									<div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
										<div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-neutral-950 shadow-xl sm:h-28 sm:w-28">
											<Image
												src={getUserAvatarUrl(selectedFriend.user)}
												alt={`${selectedFriend.user.username}'s profile picture`}
												fill
												sizes="112px"
												className="object-cover"
											/>
										</div>
										<div className="min-w-0 flex-1">
											<p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200/70">
												Connection profile
											</p>
											<div className="flex flex-wrap items-center gap-2">
												<h2 className="break-all text-2xl font-black tracking-tight text-white sm:text-3xl">
													{selectedFriend.user.username}
												</h2>
												{selectedFriend.user.isAdministrator && (
													<span className="rounded-full border border-red-400/25 bg-red-400/10 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-red-200">
														Admin
													</span>
												)}
											</div>
											<p className="mt-2 max-w-3xl whitespace-pre-wrap wrap-break-word text-sm leading-6 text-neutral-300">
												{selectedFriend.user.bio ||
													"This survivor has not added a description yet."}
											</p>
											<div className="mt-4 flex flex-wrap gap-2">
												<div className="inline-flex max-w-full items-center gap-2 rounded-lg border border-[#5865F2]/20 bg-[#5865F2]/10 px-3 py-2 text-xs text-neutral-200">
													<FaDiscord className="shrink-0 text-[#9ba4ff]" />
													<span className="truncate">
														{selectedFriend.user.discordUsername ||
															"Discord not connected"}
													</span>
												</div>
												{selectedFriend.user.steamProfileUrl ? (
													<a
														href={selectedFriend.user.steamProfileUrl}
														target="_blank"
														rel="noopener noreferrer"
														className="inline-flex max-w-full items-center gap-2 rounded-lg border border-[#66c0f4]/20 bg-[#66c0f4]/10 px-3 py-2 text-xs text-neutral-200 transition-colors hover:border-[#66c0f4]/50"
													>
														<FaSteam className="shrink-0 text-[#66c0f4]" />
														<span className="truncate">
															{selectedFriend.user.steamUsername || "Steam profile"}
														</span>
														<FaArrowUpRightFromSquare className="h-2.5 w-2.5 shrink-0 text-neutral-500" />
													</a>
												) : (
													<div className="inline-flex items-center gap-2 rounded-lg border border-neutral-800 bg-black/20 px-3 py-2 text-xs text-neutral-500">
														<FaSteam className="shrink-0" />
														Steam not connected
													</div>
												)}
											</div>
										</div>
										<Link
											href={`/profile/${selectedFriend.user.username}`}
											className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-neutral-600 bg-neutral-900/70 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.13em] text-neutral-100 transition-colors hover:border-cyan-300/60 hover:text-cyan-100"
										>
											Full profile
											<FaArrowUpRightFromSquare className="h-3 w-3" />
										</Link>
									</div>
								</section>

								<section aria-label="Friend cosmetics">
									<div className="mb-3 flex flex-wrap items-end justify-between gap-3">
										<div>
											<p className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-500">
												Collection
											</p>
											<h2 className="mt-1 flex items-center gap-2 text-lg font-black uppercase tracking-wide text-neutral-100">
												<FaShirt className="text-cyan-300" />
												Cosmetics
											</h2>
										</div>
										<p className="text-xs text-neutral-500">
											{ownedCount} of {totalCosmetics} collected
										</p>
									</div>
									<div
										role="tablist"
										aria-label="Cosmetic collection"
										className="mb-5 flex gap-2 border-b border-neutral-800"
									>
										<button
											type="button"
											role="tab"
											aria-selected={activeTab === "missing"}
											onClick={() => setActiveTab("missing")}
											className={`border-b-2 px-4 py-3 text-[11px] font-bold uppercase tracking-[0.14em] transition-colors ${
												activeTab === "missing"
													? "border-rose-300 text-rose-200"
													: "border-transparent text-neutral-500 hover:text-neutral-200"
											}`}
										>
											Missing <span className="ml-1 opacity-70">{missingCount}</span>
										</button>
										<button
											type="button"
											role="tab"
											aria-selected={activeTab === "owned"}
											onClick={() => setActiveTab("owned")}
											className={`border-b-2 px-4 py-3 text-[11px] font-bold uppercase tracking-[0.14em] transition-colors ${
												activeTab === "owned"
													? "border-emerald-300 text-emerald-200"
													: "border-transparent text-neutral-500 hover:text-neutral-200"
											}`}
										>
											Owned <span className="ml-1 opacity-70">{ownedCount}</span>
										</button>
									</div>
									<div role="tabpanel">
										{activeTab === "missing" ? (
											<MissingCosmeticsList
												missingByCategory={missingByCategory}
												totalMissing={missingCount}
											/>
										) : (
											<OwnedCosmeticsList
												ownedByCategory={ownedByCategory}
												totalOwned={ownedCount}
												totalCosmetics={totalCosmetics}
											/>
										)}
									</div>
								</section>
							</>
						) : (
							<section className="flex min-h-105 flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-800 bg-neutral-950/45 p-8 text-center">
								<div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 text-neutral-500">
									<FaUserGroup className="h-6 w-6" />
								</div>
								<h2 className="text-lg font-bold text-neutral-200">
									Your crew will appear here
								</h2>
								<p className="mt-2 max-w-sm text-sm text-neutral-500">
									Add players to your connections to explore their profiles and cosmetic
									collections.
								</p>
								<Link
									href="/search"
									className="mt-5 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-100 hover:bg-cyan-300/15"
								>
									Find Players
								</Link>
							</section>
						)}
					</div>
				</div>
			</div>
		</main>
	);
}
