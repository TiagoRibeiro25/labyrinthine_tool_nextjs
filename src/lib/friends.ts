export interface FriendUser {
	id: string;
	username: string;
	profilePictureId: string | null;
	steamAvatarUrl: string | null;
	useSteamAvatar: boolean;
	discordAvatarUrl: string | null;
	useDiscordAvatar: boolean;
	isAdministrator: boolean;
	bio: string | null;
	discordUsername: string | null;
	steamUsername: string | null;
	steamProfileUrl: string | null;
}

export const FRIEND_USER_COLUMNS = {
	id: true,
	username: true,
	profilePictureId: true,
	steamAvatarUrl: true,
	useSteamAvatar: true,
	discordAvatarUrl: true,
	useDiscordAvatar: true,
	isAdministrator: true,
	bio: true,
	discordUsername: true,
	steamUsername: true,
	steamProfileUrl: true,
} as const;
