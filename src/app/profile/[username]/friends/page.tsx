import { and, eq, or } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaArrowLeft, FaUserGroup } from "react-icons/fa6";
import { db } from "../../../../db";
import { friendRequests, users } from "../../../../db/schema";
import { getUserAvatarUrl } from "../../../../lib/avatar";
import { type FriendUser, FRIEND_USER_COLUMNS } from "../../../../lib/friends";

interface ProfileFriendsPageProps {
	params: {
		username: string;
	};
}

export default async function ProfileFriendsPage({ params }: ProfileFriendsPageProps) {
	const { username } = await params;

	const targetUserResult = await db
		.select({
			id: users.id,
			username: users.username,
		})
		.from(users)
		.where(eq(users.username, username))
		.limit(1);

	const targetUser = targetUserResult[0];

	if (!targetUser) {
		notFound();
	}

	const acceptedConnections = await db.query.friendRequests.findMany({
		where: and(
			eq(friendRequests.status, "accepted"),
			or(
				eq(friendRequests.senderId, targetUser.id),
				eq(friendRequests.receiverId, targetUser.id)
			)
		),
		with: {
			sender: { columns: FRIEND_USER_COLUMNS },
			receiver: { columns: FRIEND_USER_COLUMNS },
		},
	});

	const friends = acceptedConnections
		.map((connection) => {
			const friend =
				connection.senderId === targetUser.id ? connection.receiver : connection.sender;
			return {
				id: connection.id,
				user: friend as FriendUser,
			};
		})
		.sort((a, b) => a.user.username.localeCompare(b.user.username));

	return (
		<main className="min-h-screen text-neutral-200 flex flex-col items-center py-8 sm:py-12 px-4 sm:px-6 relative z-10 selection:bg-neutral-800/50 selection:text-neutral-200">
			<div className="w-full max-w-6xl mb-8 sm:mb-10">
				<div className="rounded-3xl border border-neutral-800/80 bg-[linear-gradient(150deg,rgba(9,12,14,0.95),rgba(18,28,31,0.9))] p-4 sm:p-6 lg:p-8 shadow-[0_24px_80px_rgba(0,0,0,0.45)] text-center">
					<h1 className="text-3xl sm:text-5xl font-black tracking-tight text-neutral-100 uppercase mb-4 flex items-center justify-center gap-3">
						<FaUserGroup className="text-cyan-300" />
						Connections
					</h1>
					<p className="text-sm sm:text-base text-neutral-400 font-medium tracking-wide mb-6 max-w-2xl mx-auto">
						<span className="text-neutral-200 font-bold">{targetUser.username}</span> has{" "}
						{friends.length} {friends.length === 1 ? "friend" : "friends"} in the fog.
					</p>
					<Link
						href={`/profile/${targetUser.username}`}
						className="group inline-flex items-center justify-center gap-2 rounded-full border border-neutral-700 bg-black/35 px-4 py-2 text-[11px] uppercase tracking-[0.16em] font-semibold text-neutral-300 hover:border-neutral-500 hover:text-neutral-100 transition-colors"
					>
						<FaArrowLeft className="w-3 h-3 group-hover:-translate-x-0.5 transition-transform" />
						Back to Profile
					</Link>
				</div>
			</div>

			<section className="w-full max-w-6xl rounded-3xl border border-neutral-800/70 bg-neutral-950/45 p-4 sm:p-6 lg:p-8 shadow-[0_18px_45px_rgba(0,0,0,0.35)]">
				{friends.length === 0 ? (
					<div className="w-full text-center py-10 border border-dashed border-neutral-800 rounded-2xl bg-neutral-950/30">
						<p className="text-neutral-500 font-medium italic">
							No active friends found for this survivor.
						</p>
					</div>
				) : (
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
						{friends.map(({ id, user }) => (
							<Link
								key={id}
								href={`/profile/${user.username}`}
								className="group flex items-center gap-3 rounded-2xl border border-neutral-800 bg-black/30 p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-neutral-600 hover:bg-neutral-900/60 sm:p-4"
							>
								<div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-neutral-700 bg-neutral-950 shadow-md sm:h-12 sm:w-12">
									<Image
										src={getUserAvatarUrl(user)}
										alt={user.username}
										fill
										className="object-cover transition-transform duration-500 group-hover:scale-110"
										sizes="96px"
									/>
								</div>
								<div className="flex min-w-0 flex-col">
									<div className="flex items-center gap-2">
										<span className="truncate text-sm font-bold text-neutral-200 transition-colors group-hover:text-white sm:text-base">
											{user.username}
										</span>
										{user.isAdministrator && (
											<span className="shrink-0 rounded-full border border-red-900/50 bg-red-950/50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-red-400">
												Admin
											</span>
										)}
									</div>
									<span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
										View Profile
									</span>
								</div>
							</Link>
						))}
					</div>
				)}
			</section>
		</main>
	);
}
