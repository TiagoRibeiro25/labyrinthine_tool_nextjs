import { and, asc, desc, eq, inArray, or, sql } from "drizzle-orm";
import { getServerSession } from "next-auth";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
	FaDiscord,
	FaLightbulb,
	FaPuzzlePiece,
	FaShirt,
	FaSteam,
	FaUserGroup,
} from "react-icons/fa6";
import EditProfileButton from "../../../components/profile/EditProfileButton";
import FriendActions from "../../../components/profile/FriendActions";
import ProfileAchievementsPanel from "../../../components/profile/ProfileAchievementsPanel";
import ProfileCommentsSection from "../../../components/profile/ProfileCommentsSection";
import { getBannerImageById } from "../../../data/profile-banners";
import { db } from "../../../db";
import {
	friendRequests,
	profileComments,
	puzzleScores,
	userCosmetics,
	users,
} from "../../../db/schema";
import { authOptions } from "../../../lib/auth";
import { getUserAvatarUrl } from "../../../lib/avatar";
import { hasBlockedUser } from "../../../lib/blocks";
import { allCosmetics, categories, getCosmeticById } from "../../../lib/cosmetics";
import { buildProfileAchievements } from "../../../lib/profile-achievements";
import { normalizeProfileCommentVisibility } from "../../../lib/profile-comments";

interface ProfilePageProps {
	params: {
		username: string;
	};
}

export default async function ProfilePage({ params }: ProfilePageProps) {
	const formatDuration = (durationMs: number) => {
		const totalSeconds = Math.floor(durationMs / 1000);
		const minutes = Math.floor(totalSeconds / 60);
		const seconds = totalSeconds % 60;
		return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
	};

	const { username } = await params;
	const [session, targetUserResult] = await Promise.all([
		getServerSession(authOptions),
		db.select().from(users).where(eq(users.username, username)).limit(1),
	]);

	const targetUser = targetUserResult[0];

	if (!targetUser) {
		notFound();
	}

	const sessionUser = session?.user as { id?: string } | undefined;
	const currentUserId = sessionUser?.id || null;
	const isOwnProfile = currentUserId === targetUser.id;

	// Default profile picture logic
	const profilePictureUrl = getUserAvatarUrl({
		profilePictureId: targetUser.profilePictureId,
		steamAvatarUrl: targetUser.steamAvatarUrl,
		useSteamAvatar: targetUser.useSteamAvatar,
		discordAvatarUrl: targetUser.discordAvatarUrl,
		useDiscordAvatar: targetUser.useDiscordAvatar,
	});
	const profileBannerUrl = getBannerImageById(targetUser.profileBannerId);
	const profileCommentVisibility = normalizeProfileCommentVisibility(
		targetUser.profileCommentVisibility
	);
	const favoriteCosmetic = targetUser.favoriteCosmeticId
		? getCosmeticById(targetUser.favoriteCosmeticId)
		: null;

	const friendRequestPromise =
		currentUserId && !isOwnProfile
			? db
					.select()
					.from(friendRequests)
					.where(
						or(
							and(
								eq(friendRequests.senderId, currentUserId),
								eq(friendRequests.receiverId, targetUser.id)
							),
							and(
								eq(friendRequests.senderId, targetUser.id),
								eq(friendRequests.receiverId, currentUserId)
							)
						)
					)
					.limit(1)
			: Promise.resolve([]);

	const friendsCountPromise = db
		.select({ count: sql<number>`count(*)`.mapWith(Number) })
		.from(friendRequests)
		.where(
			and(
				or(
					eq(friendRequests.senderId, targetUser.id),
					eq(friendRequests.receiverId, targetUser.id)
				),
				eq(friendRequests.status, "accepted")
			)
		);

	const unlockedCosmeticsPromise = db
		.select({ cosmeticId: userCosmetics.cosmeticId })
		.from(userCosmetics)
		.where(eq(userCosmetics.userId, targetUser.id));

	const lightsOutBestPromise = db
		.select({ durationMs: puzzleScores.durationMs, moves: puzzleScores.moves })
		.from(puzzleScores)
		.where(
			and(
				eq(puzzleScores.userId, targetUser.id),
				eq(puzzleScores.puzzleType, "lights-out")
			)
		)
		.orderBy(asc(puzzleScores.durationMs), asc(puzzleScores.moves))
		.limit(1);

	const sliderPuzzleBestPromise = db
		.select({ durationMs: puzzleScores.durationMs, moves: puzzleScores.moves })
		.from(puzzleScores)
		.where(
			and(
				eq(puzzleScores.userId, targetUser.id),
				eq(puzzleScores.puzzleType, "slider-puzzle")
			)
		)
		.orderBy(asc(puzzleScores.durationMs), asc(puzzleScores.moves))
		.limit(1);

	const rawCommentHistoryPromise = db
		.select({
			id: profileComments.id,
			content: profileComments.content,
			createdAt: profileComments.createdAt,
			profileUserId: profileComments.profileUserId,
		})
		.from(profileComments)
		.where(
			and(
				eq(profileComments.authorUserId, targetUser.id),
				eq(profileComments.isHidden, false)
			)
		)
		.orderBy(desc(profileComments.createdAt))
		.limit(5);

	const blockedByMePromise =
		currentUserId && !isOwnProfile
			? hasBlockedUser(currentUserId, targetUser.id)
			: Promise.resolve(false);
	const blockedByTargetPromise =
		currentUserId && !isOwnProfile
			? hasBlockedUser(targetUser.id, currentUserId)
			: Promise.resolve(false);

	const [
		existingRequestResult,
		friendsCountResult,
		unlockedCosmeticsResult,
		lightsOutBestResult,
		sliderPuzzleBestResult,
		rawCommentHistory,
		blockedByMe,
		blockedByTarget,
	] = await Promise.all([
		friendRequestPromise,
		friendsCountPromise,
		unlockedCosmeticsPromise,
		lightsOutBestPromise,
		sliderPuzzleBestPromise,
		rawCommentHistoryPromise,
		blockedByMePromise,
		blockedByTargetPromise,
	]);

	// Determine Friend Status if viewing someone else's profile
	let friendStatus: "none" | "pending_sent" | "pending_received" | "friends" = "none";
	let activeRequestId: string | null = null;

	const request = existingRequestResult[0];
	if (request) {
		activeRequestId = request.id;
		if (request.status === "accepted") {
			friendStatus = "friends";
		} else if (request.senderId === currentUserId) {
			friendStatus = "pending_sent";
		} else {
			friendStatus = "pending_received";
		}
	}

	const friendsCount = friendsCountResult[0]?.count ?? 0;
	const unlockedCount = unlockedCosmeticsResult.length;

	const lightsOutBest = lightsOutBestResult[0] ?? null;
	const sliderPuzzleBest = sliderPuzzleBestResult[0] ?? null;

	const unlockedCosmeticIds = new Set(
		unlockedCosmeticsResult.map((row) => row.cosmeticId)
	);
	const totalCosmeticsCount = allCosmetics.length;
	const categoryEntries = Object.entries(categories);
	const completedCategoryCount = categoryEntries.filter(([, items]) =>
		items.every((item) => unlockedCosmeticIds.has(item.id))
	).length;
	const totalCategoryCount = categoryEntries.length;
	const { achievements, unlockedAchievementsCount } = buildProfileAchievements({
		unlockedCount,
		friendsCount,
		completedCategoryCount,
		totalCosmeticsCount,
		lightsOutBest,
		sliderPuzzleBest,
		favoriteCosmeticId: targetUser.favoriteCosmeticId,
		formatDuration,
	});

	const historyProfileIds = Array.from(
		new Set(rawCommentHistory.map((item) => item.profileUserId))
	);
	const historyProfiles = historyProfileIds.length
		? await db
				.select({ id: users.id, username: users.username })
				.from(users)
				.where(inArray(users.id, historyProfileIds))
		: [];
	const historyProfileMap = new Map(
		historyProfiles.map((item) => [item.id, item.username])
	);

	const commentHistory = rawCommentHistory.map((item) => ({
		id: item.id,
		content: item.content,
		createdAt: item.createdAt.toISOString(),
		profileUsername: historyProfileMap.get(item.profileUserId) || "Unknown",
	}));

	return (
		<main className="relative z-10 flex min-h-screen flex-col items-center overflow-x-hidden px-3 py-5 text-neutral-200 selection:bg-cyan-400/20 selection:text-cyan-100 sm:px-6 sm:py-10">
			<div className="relative w-full max-w-7xl overflow-hidden rounded-3xl border border-neutral-800/90 bg-neutral-950/85 shadow-[0_40px_120px_rgba(0,0,0,0.55)] backdrop-blur-xl">
				<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_8%_12%,rgba(16,185,129,0.08),transparent_36%),radial-gradient(circle_at_86%_16%,rgba(56,189,248,0.1),transparent_34%)]" />

				<section className="relative border-b border-neutral-800/80">
					<div className="relative h-52 sm:h-64">
						<Image
							src={profileBannerUrl}
							alt={`${targetUser.username}'s banner`}
							fill
							className="object-cover object-center"
							sizes="(max-width: 640px) 100vw, 1280px"
						/>
						<div className="absolute inset-0 bg-linear-to-b from-black/20 via-black/35 to-neutral-950/90" />

						<div className="absolute left-4 top-[calc(env(safe-area-inset-top)+1rem)] z-20 sm:left-8 sm:top-7">
							<Link
								href="/dashboard"
								prefetch={true}
								className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/15 bg-black/45 px-4 py-2 text-xs font-medium text-neutral-100 backdrop-blur-md transition-colors hover:border-white/35 hover:bg-black/65"
							>
								&larr; Back to Dashboard
							</Link>
						</div>
					</div>

					<div className="relative z-10 px-4 pb-5 sm:px-8 sm:pb-7">
						<div className="-mt-12 flex min-w-0 items-end gap-4 sm:-mt-14 sm:gap-5">
							<div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-4 border-neutral-950 bg-neutral-900 shadow-xl sm:h-28 sm:w-28">
								<Image
									src={profilePictureUrl}
									alt={`${targetUser.username}'s avatar`}
									fill
									className="object-cover"
									sizes="(max-width: 640px) 96px, 112px"
								/>
							</div>
							<div className="min-w-0 pb-1">
								<div className="flex min-w-0 flex-wrap items-center gap-2">
									<h1 className="max-w-full truncate text-2xl font-bold tracking-tight text-white sm:text-4xl">
										{targetUser.username}
									</h1>
									{targetUser.isAdministrator && (
										<span className="rounded-full border border-red-400/30 bg-red-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-red-200">
											Admin
										</span>
									)}
								</div>
								<p className="mt-1 text-xs text-neutral-400 sm:text-sm">
									Member since {targetUser.createdAt.toLocaleDateString()}
								</p>
							</div>
						</div>
						<div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
							<div className="rounded-xl border border-neutral-800 bg-neutral-900/65 px-3 py-2.5">
								<p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
									Friends
								</p>
								<p className="mt-0.5 text-lg font-semibold text-white">{friendsCount}</p>
							</div>
							<div className="rounded-xl border border-neutral-800 bg-neutral-900/65 px-3 py-2.5">
								<p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
									Unlocked
								</p>
								<p className="mt-0.5 text-lg font-semibold text-emerald-300">
									{unlockedCount}
								</p>
							</div>
							<div className="rounded-xl border border-neutral-800 bg-neutral-900/65 px-3 py-2.5">
								<p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
									Categories
								</p>
								<p className="mt-0.5 text-lg font-semibold text-cyan-200">
									{completedCategoryCount}/{totalCategoryCount}
								</p>
							</div>
							<div className="rounded-xl border border-neutral-800 bg-neutral-900/65 px-3 py-2.5">
								<p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
									Achievements
								</p>
								<p className="mt-0.5 text-lg font-semibold text-amber-200">
									{unlockedAchievementsCount}/{achievements.length}
								</p>
							</div>
						</div>
					</div>
				</section>

				<section className="relative z-10 p-4 sm:p-7 lg:p-9">
					<div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-7">
						<div className="space-y-5">
							<div className="rounded-2xl border border-neutral-800 bg-neutral-900/35 p-5 sm:p-6">
								<p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
									About
								</p>
								<p className="text-sm sm:text-[15px] text-neutral-200 leading-relaxed max-w-3xl">
									{targetUser.bio || "No survivor bio yet. Edit profile to add one."}
								</p>
							</div>

							<div className="rounded-2xl border border-neutral-800 bg-neutral-900/35 p-5 sm:p-6">
								<div className="flex items-center justify-between gap-3 mb-4">
									<h3 className="text-[11px] font-bold text-neutral-500 uppercase tracking-[0.2em] flex items-center gap-2">
										<FaShirt /> Collection
									</h3>
									<span className="text-[11px] font-bold text-emerald-400 uppercase tracking-[0.17em]">
										{unlockedCount} Unlocked
									</span>
								</div>

								<div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
									<Link
										href={`/profile/${targetUser.username}/owned`}
										prefetch={true}
										className="rounded-xl border border-neutral-700 bg-neutral-900/65 px-4 py-3 hover:border-emerald-500/60 hover:bg-neutral-800/70 transition-colors group"
									>
										<p className="text-sm font-bold uppercase tracking-[0.13em] text-neutral-100">
											Owned Cosmetics
										</p>
										<p className="text-xs text-neutral-500 mt-1">
											Browse items already unlocked
										</p>
										<p className="text-xs text-emerald-300 mt-3 group-hover:translate-x-1 transition-transform">
											Open wardrobe &rarr;
										</p>
									</Link>
									<Link
										href={`/profile/${targetUser.username}/missing`}
										prefetch={true}
										className="rounded-xl border border-neutral-700 bg-neutral-900/65 px-4 py-3 hover:border-cyan-500/60 hover:bg-neutral-800/70 transition-colors group"
									>
										<p className="text-sm font-bold uppercase tracking-[0.13em] text-neutral-100">
											Missing Cosmetics
										</p>
										<p className="text-xs text-neutral-500 mt-1">
											View items yet to be discovered
										</p>
										<p className="text-xs text-cyan-300 mt-3 group-hover:translate-x-1 transition-transform">
											Open collection gap &rarr;
										</p>
									</Link>
									<div className="rounded-xl border border-neutral-700 bg-neutral-900/65 px-4 py-3 lg:col-span-2">
										<p className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">
											Favorite Cosmetic
										</p>
										<p className="text-sm font-bold uppercase tracking-[0.12em] text-neutral-100 mt-2">
											{favoriteCosmetic?.name || "No favorite cosmetic selected"}
										</p>
									</div>
								</div>
							</div>

							<div className="rounded-2xl border border-neutral-800 bg-neutral-900/35 p-5 sm:p-6">
								<p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
									Puzzle Records
								</p>
								<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
									<div className="rounded-xl border border-neutral-700 bg-neutral-900/65 px-4 py-3">
										<div className="flex items-center justify-between gap-3">
											<div className="flex items-center gap-2 text-neutral-100">
												<FaLightbulb className="text-amber-400" />
												<span className="text-xs font-bold uppercase tracking-[0.14em]">
													Lights Out
												</span>
											</div>
											<span className="text-xs text-neutral-300 font-semibold">
												{lightsOutBest
													? `${formatDuration(lightsOutBest.durationMs)} (${lightsOutBest.moves} moves)`
													: "No record"}
											</span>
										</div>
									</div>
									<div className="rounded-xl border border-neutral-700 bg-neutral-900/65 px-4 py-3">
										<div className="flex items-center justify-between gap-3">
											<div className="flex items-center gap-2 text-neutral-100">
												<FaPuzzlePiece className="text-sky-400" />
												<span className="text-xs font-bold uppercase tracking-[0.14em]">
													Slider Puzzle
												</span>
											</div>
											<span className="text-xs text-neutral-300 font-semibold">
												{sliderPuzzleBest
													? `${formatDuration(sliderPuzzleBest.durationMs)} (${sliderPuzzleBest.moves} moves)`
													: "No record"}
											</span>
										</div>
									</div>
								</div>
							</div>

							<ProfileAchievementsPanel
								achievements={achievements}
								unlockedAchievementsCount={unlockedAchievementsCount}
								completedCategoryCount={completedCategoryCount}
								totalCategoryCount={totalCategoryCount}
							/>
						</div>

						<aside className="space-y-5">
							<div className="rounded-2xl border border-neutral-800 bg-neutral-900/35 p-5">
								<div className="space-y-3">
									<Link
										href={`/profile/${targetUser.username}/friends`}
										className="inline-flex items-center gap-2 rounded-lg border border-neutral-700 bg-neutral-900/70 px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-neutral-200 hover:border-cyan-500/60 hover:text-cyan-200 transition-colors"
									>
										<FaUserGroup className="text-neutral-400" />
										View Friends
									</Link>
									<div className="flex flex-col gap-2.5">
										{isOwnProfile ? (
											<EditProfileButton
												initialData={{
													bio: targetUser.bio,
													discordUsername: targetUser.discordUsername,
													discordAvatarUrl: targetUser.discordAvatarUrl,
													useDiscordAvatar: targetUser.useDiscordAvatar,
													steamUsername: targetUser.steamUsername,
													steamAvatarUrl: targetUser.steamAvatarUrl,
													useSteamAvatar: targetUser.useSteamAvatar,
													steamProfileUrl: targetUser.steamProfileUrl,
													profileCommentVisibility,
													profilePictureId: targetUser.profilePictureId,
													profileBannerId: targetUser.profileBannerId,
													favoriteCosmeticId: targetUser.favoriteCosmeticId,
												}}
											/>
										) : currentUserId ? (
											<>
												<FriendActions
													targetUsername={targetUser.username}
													initialStatus={friendStatus}
													initialRequestId={activeRequestId}
													initialIsBlocked={blockedByMe}
													isBlockedByTarget={blockedByTarget}
												/>
												{friendStatus === "friends" && (
													<Link
														href={`/compare/${targetUser.username}`}
														className="w-full flex items-center justify-center px-4 py-2.5 rounded-lg border border-neutral-700 bg-neutral-900/70 text-neutral-100 text-xs font-bold uppercase tracking-[0.14em] hover:border-cyan-500/60 hover:text-cyan-200 transition-colors"
													>
														Compare Collections
													</Link>
												)}
											</>
										) : (
											<Link
												href="/login"
												className="w-full flex items-center justify-center px-4 py-2.5 rounded-lg border border-neutral-700 bg-neutral-900/60 text-neutral-300 text-xs font-bold uppercase tracking-[0.14em] hover:border-cyan-500/60 hover:text-cyan-200 transition-colors"
											>
												Login to Add Friend
											</Link>
										)}
									</div>
								</div>
							</div>

							<div className="rounded-2xl border border-neutral-800 bg-neutral-900/35 p-5">
								<h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
									Connections
								</h3>
								<div className="space-y-3">
									{targetUser.steamProfileUrl ? (
										<a
											href={targetUser.steamProfileUrl}
											target="_blank"
											rel="noopener noreferrer"
											className="flex items-center gap-3 rounded-lg border border-neutral-700 bg-neutral-900/65 px-3 py-2 text-neutral-200 hover:border-blue-500/60 hover:text-white transition-colors"
										>
											<FaSteam className="text-lg text-neutral-400" />
											<span className="text-sm truncate">
												{targetUser.steamUsername || "Steam Profile"}
											</span>
										</a>
									) : (
										<div className="flex items-center gap-3 rounded-lg border border-neutral-800 bg-neutral-900/40 px-3 py-2 text-neutral-500">
											<FaSteam className="text-lg opacity-60" />
											<span className="text-sm italic">Steam not connected</span>
										</div>
									)}
									{targetUser.discordUsername ? (
										<div className="flex items-center gap-3 rounded-lg border border-neutral-700 bg-neutral-900/65 px-3 py-2 text-neutral-200">
											<FaDiscord className="text-lg text-[#5865F2]" />
											<span className="text-sm select-all truncate">
												{targetUser.discordUsername}
											</span>
										</div>
									) : (
										<div className="flex items-center gap-3 rounded-lg border border-neutral-800 bg-neutral-900/40 px-3 py-2 text-neutral-500">
											<FaDiscord className="text-lg opacity-60" />
											<span className="text-sm italic">Discord not connected</span>
										</div>
									)}
								</div>
							</div>
						</aside>
					</div>

					<ProfileCommentsSection
						profileUsername={targetUser.username}
						isOwnProfile={isOwnProfile}
						isLoggedIn={Boolean(currentUserId)}
						historyItems={commentHistory}
					/>
				</section>
			</div>
		</main>
	);
}
