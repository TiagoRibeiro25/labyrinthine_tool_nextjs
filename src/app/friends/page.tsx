import { eq, inArray, or } from "drizzle-orm";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import ConnectionsWorkspace from "../../components/friends/ConnectionsWorkspace";
import { db } from "../../db";
import { friendRequests, userCosmetics } from "../../db/schema";
import { authOptions } from "../../lib/auth";
import { type FriendUser, FRIEND_USER_COLUMNS } from "../../lib/friends";
import { allCosmetics } from "../../lib/cosmetics";

export default async function FriendsPage() {
	const session = await getServerSession(authOptions);
	const sessionUser = session?.user as { id?: string } | undefined;

	if (!session || !sessionUser || !sessionUser.id) {
		redirect("/login");
	}

	const currentUserId = sessionUser.id;

	const allConnections = await db.query.friendRequests.findMany({
		where: or(
			eq(friendRequests.senderId, currentUserId),
			eq(friendRequests.receiverId, currentUserId)
		),
		with: {
			sender: { columns: FRIEND_USER_COLUMNS },
			receiver: { columns: FRIEND_USER_COLUMNS },
		},
	});

	const friends: { id: string; user: FriendUser }[] = [];
	const receivedRequests: { id: string; user: FriendUser }[] = [];
	const sentRequests: { id: string; user: FriendUser }[] = [];

	allConnections.forEach((conn) => {
		const isSender = conn.senderId === currentUserId;
		const otherUser = isSender ? conn.receiver : conn.sender;

		if (conn.status === "accepted") {
			friends.push({ id: conn.id, user: otherUser });
		} else if (conn.status === "pending") {
			if (isSender) {
				sentRequests.push({ id: conn.id, user: otherUser });
			} else {
				receivedRequests.push({ id: conn.id, user: otherUser });
			}
		}
	});

	const friendIds = friends.map(({ user }) => user.id);
	const unlockedRecords =
		friendIds.length > 0
			? await db
					.select({
						userId: userCosmetics.userId,
						cosmeticId: userCosmetics.cosmeticId,
					})
					.from(userCosmetics)
					.where(inArray(userCosmetics.userId, friendIds))
			: [];
	const cosmeticsByUserId = new Map<string, number[]>();

	for (const { userId, cosmeticId } of unlockedRecords) {
		const userCosmetics = cosmeticsByUserId.get(userId) ?? [];
		userCosmetics.push(cosmeticId);
		cosmeticsByUserId.set(userId, userCosmetics);
	}

	return (
		<ConnectionsWorkspace
			friends={friends.map(({ id, user }) => ({
				id,
				user,
				cosmeticIds: cosmeticsByUserId.get(user.id) ?? [],
			}))}
			receivedRequests={receivedRequests}
			sentRequests={sentRequests}
			totalCosmetics={allCosmetics.length}
		/>
	);
}
