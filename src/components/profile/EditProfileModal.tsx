"use client";

import { signOut } from "next-auth/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FaXmark } from "react-icons/fa6";
import { PROFILE_BANNER_OPTIONS } from "../../data/profile-banners";
import { useApi } from "../../hooks/useApi";
import { useOnClickOutside } from "../../hooks/useOnClickOutside";
import { useToast } from "../../hooks/useToast";
import { allCosmetics } from "../../lib/cosmetics";
import { DELETE_ACCOUNT_CONFIRMATION_PHRASE } from "../../constants/account";
import {
	CLICK_SPARK_DISABLED_STORAGE_KEY,
	CLICK_SPARK_PREFERENCE_CHANGED_EVENT,
} from "../../constants/ui";
import { AVAILABLE_AVATARS } from "@/constants/profile-avatars";
import type { EditProfileInitialData } from "./EditProfileData";

interface EditProfileModalProps {
	isOpen: boolean;
	onClose: () => void;
	initialData: EditProfileInitialData;
}

export default function EditProfileModal({
	isOpen,
	onClose,
	initialData,
}: EditProfileModalProps) {
	const router = useRouter();
	const modalRef = useRef<HTMLDivElement>(null);

	useOnClickOutside(modalRef, onClose);

	useEffect(() => {
		if (!isOpen || typeof document === "undefined") {
			return;
		}

		const originalOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";

		return () => {
			document.body.style.overflow = originalOverflow;
		};
	}, [isOpen]);

	const [bio, setBio] = useState<string>(initialData.bio || "");
	const [profilePictureId, setProfilePictureId] = useState<string>(
		initialData.profilePictureId || "1"
	);
	const [profileCommentVisibility, setProfileCommentVisibility] = useState<
		"everyone" | "friends_only" | "no_one"
	>(initialData.profileCommentVisibility || "everyone");
	const [useDiscordAvatar, setUseDiscordAvatar] = useState<boolean>(
		initialData.useDiscordAvatar
	);
	const [useSteamAvatar, setUseSteamAvatar] = useState<boolean>(
		initialData.useSteamAvatar
	);
	const [profileBannerId, setProfileBannerId] = useState<string>(
		initialData.profileBannerId || "chap1"
	);
	const [favoriteCosmeticId, setFavoriteCosmeticId] = useState<string>(
		initialData.favoriteCosmeticId ? String(initialData.favoriteCosmeticId) : ""
	);
	const [deleteConfirmationPhrase, setDeleteConfirmationPhrase] = useState<string>("");
	const [isClickSparkDisabled, setIsClickSparkDisabled] = useState<boolean>(false);
	const [deletingAccount, setDeletingAccount] = useState<boolean>(false);
	const [localError, setLocalError] = useState<string>("");
	const { loading, error: apiError, execute, setError: setApiError } = useApi();
	const toast = useToast();

	const error = localError || apiError;

	useEffect(() => {
		if (typeof window === "undefined") {
			return;
		}

		setIsClickSparkDisabled(
			window.localStorage.getItem(CLICK_SPARK_DISABLED_STORAGE_KEY) === "true"
		);
	}, []);

	const handleClickSparkPreferenceChange = (disabled: boolean) => {
		setIsClickSparkDisabled(disabled);

		if (typeof window === "undefined") {
			return;
		}

		window.localStorage.setItem(
			CLICK_SPARK_DISABLED_STORAGE_KEY,
			disabled ? "true" : "false"
		);
		window.dispatchEvent(new Event(CLICK_SPARK_PREFERENCE_CHANGED_EVENT));
	};

	if (!isOpen || typeof document === "undefined") return null;

	const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
		e.preventDefault();
		setLocalError("");
		setApiError(null);

		try {
			await execute("/api/profile", {
				method: "PUT",
				body: JSON.stringify({
					bio,
					profileCommentVisibility,
					profilePictureId,
					useDiscordAvatar,
					useSteamAvatar,
					profileBannerId,
					favoriteCosmeticId: favoriteCosmeticId ? Number(favoriteCosmeticId) : null,
				}),
			});

			toast.success("Profile updated", "Your profile changes were saved.");
			router.refresh();
			onClose();
		} catch (err) {
			const message =
				err instanceof Error ? err.message : "Failed to save profile changes.";
			toast.error("Could not update profile", message);
		}
	};

	const handleConnectDiscord = () => {
		const currentPath =
			typeof window !== "undefined"
				? `${window.location.pathname}${window.location.search}`
				: "/";
		const authUrl = `/api/auth/discord/connect?returnTo=${encodeURIComponent(currentPath)}`;
		window.location.href = authUrl;
	};

	const handleConnectSteam = () => {
		const currentPath =
			typeof window !== "undefined"
				? `${window.location.pathname}${window.location.search}`
				: "/";
		const authUrl = `/api/auth/steam/connect?returnTo=${encodeURIComponent(currentPath)}`;
		window.location.href = authUrl;
	};

	const handleDeleteAccount = async () => {
		if (deleteConfirmationPhrase.trim() !== DELETE_ACCOUNT_CONFIRMATION_PHRASE) {
			setLocalError(
				`Type "${DELETE_ACCOUNT_CONFIRMATION_PHRASE}" exactly to enable deletion.`
			);
			return;
		}

		setLocalError("");
		setApiError(null);
		setDeletingAccount(true);

		try {
			await execute("/api/profile", {
				method: "DELETE",
				body: JSON.stringify({
					confirmationPhrase: deleteConfirmationPhrase.trim(),
				}),
			});

			toast.success("Account deleted", "Your account and related data were removed.");
			await signOut({ callbackUrl: "/" });
		} catch (err) {
			const message = err instanceof Error ? err.message : "Failed to delete account.";
			setLocalError(message);
			toast.error("Could not delete account", message);
		} finally {
			setDeletingAccount(false);
		}
	};

	const modalContent = (
		<div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/80 p-0 backdrop-blur-md sm:p-5 lg:p-8">
			<div
				ref={modalRef}
				role="dialog"
				aria-modal="true"
				aria-labelledby="edit-profile-title"
				className="relative flex h-full max-h-[100dvh] w-full max-w-5xl flex-col overflow-hidden border border-neutral-700/70 bg-neutral-950 text-neutral-100 shadow-[0_24px_100px_rgba(0,0,0,0.75)] sm:h-auto sm:max-h-[min(90dvh,900px)] sm:rounded-2xl"
			>
				<header className="relative flex shrink-0 items-center justify-between gap-4 border-b border-neutral-800 bg-neutral-900/70 px-4 py-4 sm:px-7 sm:py-5">
					<div className="min-w-0">
						<p className="mb-1 text-[10px] font-bold uppercase tracking-[0.24em] text-emerald-400">
							Survivor settings
						</p>
						<h2
							id="edit-profile-title"
							className="text-xl font-black uppercase tracking-tight text-neutral-100 sm:text-2xl"
						>
							Edit Profile
						</h2>
						<p className="mt-1 hidden text-sm text-neutral-400 sm:block">
							Make your profile your own.
						</p>
					</div>
					<button
						type="button"
						onClick={onClose}
						aria-label="Close edit profile"
						className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-700 bg-neutral-900 text-neutral-400 transition hover:border-neutral-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-50"
						disabled={loading || deletingAccount}
					>
						<FaXmark className="h-5 w-5" />
					</button>
				</header>

				<form
					onSubmit={handleSubmit}
					className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 py-5 sm:px-7 sm:py-6"
				>
					{error && (
						<div
							role="alert"
							className="mb-5 rounded-xl border border-red-500/30 bg-red-950/40 p-3 text-sm font-medium text-red-200"
						>
							{error}
						</div>
					)}

					<div className="space-y-2 rounded-2xl border border-neutral-800 bg-neutral-900/35 p-4 sm:p-5">
						<label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-300">
							Bio
						</label>
						<textarea
							placeholder="Tell other survivors about your journey..."
							value={bio}
							onChange={(e) => setBio(e.target.value)}
							maxLength={280}
							rows={4}
							className="w-full resize-y rounded-xl border border-neutral-700 bg-black/30 px-4 py-3 text-neutral-100 placeholder:text-neutral-600 transition focus:border-emerald-500/70 focus:bg-black/50 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
						/>
						<p className="text-right text-xs tabular-nums text-neutral-500">
							{bio.length}/280 characters
						</p>
					</div>

					<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
						<div className="space-y-2">
							<label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-300">
								Discord
							</label>
							<div className="flex h-full flex-col rounded-2xl border border-neutral-800 bg-neutral-900/35 p-4 text-neutral-100 sm:p-5">
								<p className="text-sm text-neutral-300">
									{initialData.discordUsername
										? `Linked as ${initialData.discordUsername}`
										: "No Discord account linked yet."}
								</p>
								<p className="mt-1 text-xs text-neutral-500">
									Connect with Discord to sync your username and avatar automatically.
								</p>
								<label className="mt-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-neutral-400">
									<input
										type="checkbox"
										checked={useDiscordAvatar}
										onChange={(event) => {
											const checked = event.target.checked;
											setUseDiscordAvatar(checked);
											if (checked) {
												setUseSteamAvatar(false);
											}
										}}
										disabled={
											loading || (!initialData.discordAvatarUrl && !useDiscordAvatar)
										}
										className="h-4 w-4 accent-neutral-200"
									/>
									Use Discord avatar
								</label>
								{!initialData.discordAvatarUrl && (
									<p className="mt-1 text-[10px] text-neutral-600 uppercase tracking-widest">
										Link Discord with an avatar to enable this option.
									</p>
								)}
								<button
									type="button"
									onClick={handleConnectDiscord}
									disabled={loading}
									className="mt-4 min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-800 px-4 py-2 text-xs font-bold uppercase tracking-widest text-neutral-100 transition hover:border-neutral-500 hover:bg-neutral-700 disabled:opacity-50 sm:w-auto cursor-pointer"
								>
									{initialData.discordUsername ? "Reconnect Discord" : "Connect Discord"}
								</button>
							</div>
						</div>

						<div className="space-y-2">
							<label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-300">
								Steam
							</label>
							<div className="flex h-full flex-col rounded-2xl border border-neutral-800 bg-neutral-900/35 p-4 text-neutral-100 sm:p-5">
								<p className="text-sm text-neutral-300">
									{initialData.steamUsername
										? `Linked as ${initialData.steamUsername}`
										: "No Steam account linked yet."}
								</p>
								<p className="mt-1 text-xs text-neutral-500">
									Connect with Steam to sync your profile name and avatar automatically.
								</p>
								{initialData.steamProfileUrl && (
									<a
										href={initialData.steamProfileUrl}
										target="_blank"
										rel="noopener noreferrer"
										className="mt-1 inline-block text-xs text-neutral-400 hover:text-neutral-200 underline underline-offset-2"
									>
										View linked Steam profile
									</a>
								)}
								<p className="mt-1 text-[10px] text-neutral-600 uppercase tracking-widest">
									Steam profile URL is synced automatically when you connect Steam.
								</p>
								<label className="mt-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-neutral-400">
									<input
										type="checkbox"
										checked={useSteamAvatar}
										onChange={(event) => {
											const checked = event.target.checked;
											setUseSteamAvatar(checked);
											if (checked) {
												setUseDiscordAvatar(false);
											}
										}}
										disabled={loading || (!initialData.steamAvatarUrl && !useSteamAvatar)}
										className="h-4 w-4 accent-neutral-200"
									/>
									Use Steam avatar
								</label>
								{!initialData.steamAvatarUrl && (
									<p className="mt-1 text-[10px] text-neutral-600 uppercase tracking-widest">
										Link Steam with an avatar to enable this option.
									</p>
								)}
								<button
									type="button"
									onClick={handleConnectSteam}
									disabled={loading}
									className="mt-4 min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-800 px-4 py-2 text-xs font-bold uppercase tracking-widest text-neutral-100 transition hover:border-neutral-500 hover:bg-neutral-700 disabled:opacity-50 sm:w-auto cursor-pointer"
								>
									{initialData.steamUsername ? "Reconnect Steam" : "Connect Steam"}
								</button>
							</div>
						</div>
					</div>

					<div className="grid grid-cols-1 gap-4 md:grid-cols-2 mt-12">
						<div className="space-y-2">
							<label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-300">
								Wall Comment Permissions
							</label>
							<select
								value={profileCommentVisibility}
								onChange={(event) =>
									setProfileCommentVisibility(
										event.target.value as "everyone" | "friends_only" | "no_one"
									)
								}
								className="min-h-12 w-full rounded-xl border border-neutral-800 bg-neutral-900/60 px-4 py-3 text-neutral-100 transition focus:border-emerald-500/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
							>
								<option value="everyone">Everyone</option>
								<option value="friends_only">Friends only</option>
								<option value="no_one">No one</option>
							</select>
						</div>

						<div className="space-y-2">
							<label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-300">
								Click Spark Effect
							</label>
							<div className="flex min-h-12 flex-col justify-center rounded-xl border border-neutral-800 bg-neutral-900/60 px-4 py-3 text-neutral-100">
								<label className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-neutral-400">
									<input
										type="checkbox"
										checked={isClickSparkDisabled}
										onChange={(event) =>
											handleClickSparkPreferenceChange(event.target.checked)
										}
										disabled={loading || deletingAccount}
										className="h-4 w-4 accent-neutral-200"
									/>
									Disable click spark effect
								</label>
								<p className="mt-1 text-[10px] text-neutral-600 uppercase tracking-widest">
									Saved locally on this browser.
								</p>
							</div>
						</div>

						<div className="space-y-2">
							<label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-300">
								Favorite Cosmetic
							</label>
							<select
								value={favoriteCosmeticId}
								onChange={(e) => setFavoriteCosmeticId(e.target.value)}
								className="min-h-12 w-full rounded-xl border border-neutral-800 bg-neutral-900/60 px-4 py-3 text-neutral-100 transition focus:border-emerald-500/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
							>
								<option value="">No favorite selected</option>
								{allCosmetics.map((cosmetic) => (
									<option key={cosmetic.id} value={cosmetic.id}>
										{cosmetic.name}
									</option>
								))}
							</select>
						</div>
					</div>

					<div className="space-y-3">
						<div>
							<h3 className="text-sm font-bold text-neutral-100">Profile banner</h3>
							<p className="mt-1 text-xs text-neutral-500">
								Choose the cover shown on your profile.
							</p>
						</div>
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
							{PROFILE_BANNER_OPTIONS.map((banner) => (
								<button
									key={banner.id}
									type="button"
									onClick={() => setProfileBannerId(banner.id)}
									aria-pressed={profileBannerId === banner.id}
									aria-label={`Choose ${banner.label} banner`}
									className={`group relative aspect-21/7 w-full overflow-hidden rounded-xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
										profileBannerId === banner.id
											? "border-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.2)]"
											: "border-neutral-800 hover:border-neutral-500 cursor-pointer"
									}`}
								>
									<Image
										src={banner.imageUrl}
										alt=""
										fill
										className="object-cover transition duration-300 group-hover:scale-[1.03]"
										sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 40vw"
									/>
									<div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/10 to-transparent" />
									<span className="absolute bottom-3 left-3 text-xs font-bold uppercase tracking-widest text-white">
										{banner.label}
									</span>
									{profileBannerId === banner.id && (
										<span className="absolute right-3 top-3 rounded-full bg-emerald-400 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-neutral-950">
											Selected
										</span>
									)}
								</button>
							))}
						</div>
					</div>

					<div className="space-y-3">
						<div>
							<h3 className="text-sm font-bold text-neutral-100">Profile picture</h3>
							<p className="mt-1 text-xs text-neutral-500">
								Select an avatar for your profile.
							</p>
						</div>
						<div className="grid grid-cols-5 gap-2.5 sm:grid-cols-7 sm:gap-3">
							{AVAILABLE_AVATARS.map((id) => (
								<button
									key={id}
									type="button"
									onClick={() => setProfilePictureId(id)}
									aria-pressed={profilePictureId === id}
									aria-label={`Choose avatar ${id}`}
									className={`relative aspect-square min-w-0 overflow-hidden rounded-xl border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
										profilePictureId === id
											? "scale-105 border-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.3)]"
											: "border-neutral-800 opacity-70 hover:border-neutral-500 hover:opacity-100 cursor-pointer"
									}`}
								>
									<Image
										src={`/images/profile_pictures/${id}.webp`}
										alt=""
										fill
										className="object-cover"
										sizes="(max-width: 640px) 18vw, 96px"
									/>
								</button>
							))}
						</div>
					</div>

					<div className="rounded-2xl border border-red-900/60 bg-red-950/15 p-4 sm:p-5">
						<div className="space-y-3">
							<p className="text-xs font-bold text-red-300 uppercase tracking-widest">
								Danger Zone
							</p>
							<p className="text-xs text-red-200/90">
								This will permanently delete your account and all related data. This
								action cannot be undone.
							</p>
							<p className="text-[11px] text-red-300/90 font-semibold">
								Type{" "}
								<span className="font-black tracking-wide">
									{DELETE_ACCOUNT_CONFIRMATION_PHRASE}
								</span>{" "}
								to enable account deletion.
							</p>
							<input
								type="text"
								value={deleteConfirmationPhrase}
								onChange={(event) => setDeleteConfirmationPhrase(event.target.value)}
								placeholder={DELETE_ACCOUNT_CONFIRMATION_PHRASE}
								disabled={loading || deletingAccount}
								className="min-h-12 w-full rounded-xl border border-red-900/70 bg-black/30 px-4 py-3 text-red-100 placeholder:text-red-300/40 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
							/>
							<button
								type="button"
								onClick={handleDeleteAccount}
								disabled={
									loading ||
									deletingAccount ||
									deleteConfirmationPhrase.trim() !== DELETE_ACCOUNT_CONFIRMATION_PHRASE
								}
								className="min-h-12 w-full rounded-xl border border-red-700 bg-red-950/60 px-6 py-3 text-sm font-bold uppercase tracking-widest text-red-100 transition hover:border-red-500 hover:bg-red-900/70 disabled:cursor-not-allowed disabled:opacity-50"
							>
								{deletingAccount ? "Deleting Account..." : "Delete Account"}
							</button>
						</div>
					</div>

					<div className="-mx-4 sticky bottom-0 grid shrink-0 grid-cols-2 gap-3 border-t border-neutral-800 bg-neutral-950/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:-mx-7 sm:px-7 sm:py-4 sm:pb-4">
						<button
							type="button"
							onClick={onClose}
							disabled={loading || deletingAccount}
							className="min-h-12 rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-xs font-bold uppercase tracking-widest text-neutral-300 transition hover:border-neutral-500 hover:bg-neutral-800 hover:text-white disabled:opacity-50 sm:text-sm cursor-pointer"
						>
							Cancel
						</button>
						<button
							type="submit"
							disabled={loading || deletingAccount}
							className="min-h-12 rounded-xl border border-emerald-400/40 bg-emerald-400 px-4 py-3 text-xs font-black uppercase tracking-widest text-neutral-950 transition hover:bg-emerald-300 disabled:opacity-50 sm:text-sm cursor-pointer"
						>
							{loading ? "Saving..." : "Save Changes"}
						</button>
					</div>
				</form>
			</div>
		</div>
	);

	return createPortal(modalContent, document.body);
}
