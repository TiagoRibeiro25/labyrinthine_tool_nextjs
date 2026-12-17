"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
	FaChevronDown,
	FaChevronUp,
	FaKey,
	FaMagnifyingGlass,
	FaTrashCan,
	FaUser,
	FaUsers,
} from "react-icons/fa6";
import { useDebounce } from "use-debounce";
import { ADMIN_USERS_LIST_LIMIT } from "../../constants/admin";
import { useApi } from "../../hooks/useApi";
import { useToast } from "../../hooks/useToast";

interface AdminManagedUser {
	id: string;
	username: string;
	isAdministrator: boolean;
	createdViaDiscord: boolean;
	createdAt: string;
}

interface AdminUserManagementSectionProps {
	users: AdminManagedUser[];
	currentUserId: string;
}

export default function AdminUserManagementSection({
	users,
	currentUserId,
}: AdminUserManagementSectionProps) {
	const router = useRouter();
	const { success, error } = useToast();
	const { execute: executeAction, loading: actionLoading } = useApi<{
		message: string;
	}>();
	const {
		execute: executeSearch,
		loading: searchLoading,
		setData: setSearchResults,
	} = useApi<AdminManagedUser[]>();

	const [searchQuery, setSearchQuery] = useState<string>("");
	const [displayedUsers, setDisplayedUsers] = useState<AdminManagedUser[]>(users);
	const [expandedUserIds, setExpandedUserIds] = useState<Record<string, boolean>>({});
	const [passwordDrafts, setPasswordDrafts] = useState<Record<string, string>>({});
	const [deleteConfirmations, setDeleteConfirmations] = useState<Record<string, string>>(
		{}
	);
	const [newUsernameDrafts, setNewUsernameDrafts] = useState<Record<string, string>>({});

	const [debouncedQuery] = useDebounce(searchQuery, 400);
	const isSearching = debouncedQuery.trim().length > 0;

	useEffect(() => {
		setDisplayedUsers(users);
	}, [users]);

	useEffect(() => {
		const trimmedQuery = debouncedQuery.trim();

		if (!trimmedQuery) {
			setSearchResults(null);
			setDisplayedUsers(users);
			return;
		}

		executeSearch(`/api/admin/users?q=${encodeURIComponent(trimmedQuery)}`)
			.then((results) => {
				setDisplayedUsers(results ?? []);
			})
			.catch(() => {
				setDisplayedUsers([]);
			});
	}, [debouncedQuery, executeSearch, setSearchResults, users]);

	const toggleExpanded = (userId: string) => {
		setExpandedUserIds((current) => ({
			...current,
			[userId]: !current[userId],
		}));
	};

	const handlePasswordChange = async (user: AdminManagedUser) => {
		const password = passwordDrafts[user.id]?.trim() ?? "";

		if (password.length < 6) {
			error("Invalid password", "Password must be at least 6 characters long.");
			return;
		}

		if (
			!window.confirm(
				`Set a new password for "${user.username}"? They will need to use it on their next login.`
			)
		) {
			return;
		}

		try {
			const result = await executeAction(`/api/admin/users/${user.id}/password`, {
				method: "PATCH",
				body: JSON.stringify({ password }),
			});

			success("Password updated", result?.message ?? "Password updated successfully.");
			setPasswordDrafts((current) => ({ ...current, [user.id]: "" }));
			router.refresh();
		} catch (err) {
			const message = err instanceof Error ? err.message : "Failed to update password.";
			error("Password update failed", message);
		}
	};

	const handleDeleteUser = async (user: AdminManagedUser) => {
		const confirmationUsername = deleteConfirmations[user.id]?.trim() ?? "";

		if (confirmationUsername !== user.username) {
			error(
				"Confirmation required",
				`Type "${user.username}" exactly to confirm deletion.`
			);
			return;
		}

		if (
			!window.confirm(
				`Permanently delete "${user.username}" and all associated data? This cannot be undone.`
			)
		) {
			return;
		}

		try {
			const result = await executeAction(`/api/admin/users/${user.id}`, {
				method: "DELETE",
				body: JSON.stringify({ confirmationUsername }),
			});

			success("Account deleted", result?.message ?? "Account deleted successfully.");
			setDeleteConfirmations((current) => {
				const next = { ...current };
				delete next[user.id];
				return next;
			});
			setExpandedUserIds((current) => {
				const next = { ...current };
				delete next[user.id];
				return next;
			});
			router.refresh();
		} catch (err) {
			const message = err instanceof Error ? err.message : "Failed to delete account.";
			error("Deletion failed", message);
		}
	};

	const canDeleteUser = (user: AdminManagedUser) =>
		user.id !== currentUserId && !user.isAdministrator;

	const handleUsernameChange = async (user: AdminManagedUser) => {
		const newUsername = newUsernameDrafts[user.id]?.trim() ?? "";

		if (!newUsername) {
			error("Invalid username", "Username cannot be empty.");
			return;
		}

		if (newUsername.toLowerCase() === user.username.toLowerCase()) {
			error("No change", "The new username is the same as the current one.");
			return;
		}

		if (
			!window.confirm(
				`Change username for "${user.username}" to "${newUsername}"? This will update their account immediately.`
			)
		) {
			return;
		}

		try {
			const result = await executeAction(`/api/admin/users/${user.id}/username`, {
				method: "PATCH",
				body: JSON.stringify({ username: newUsername }),
			});

			success("Username updated", result?.message ?? "Username updated successfully.");
			setNewUsernameDrafts((current) => ({ ...current, [user.id]: "" }));
			router.refresh();
		} catch (err) {
			const message = err instanceof Error ? err.message : "Failed to update username.";
			error("Username update failed", message);
		}
	};

	return (
		<section className="mt-6 rounded-2xl border border-neutral-800/80 bg-black/40 p-5 sm:p-6">
			<div className="mb-5 border-b border-neutral-800/50 pb-4">
				<h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-neutral-400">
					<FaUsers /> User accounts
				</h3>
				<p className="mt-2 text-sm leading-relaxed text-neutral-400">
					Showing up to {ADMIN_USERS_LIST_LIMIT} accounts. Search by username to find
					others. Expand a row to manage accounts. Password reset is only available for
					username/password signups.
				</p>
			</div>

			<div className="mb-5">
				<label
					htmlFor="admin-user-search"
					className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-500"
				>
					<FaMagnifyingGlass /> Search by username
				</label>
				<input
					id="admin-user-search"
					type="search"
					value={searchQuery}
					onChange={(event) => setSearchQuery(event.target.value)}
					placeholder="Search username..."
					className="w-full rounded-xl border border-neutral-800 bg-neutral-950/70 px-4 py-3 text-sm text-neutral-200 placeholder:text-neutral-600 transition-colors focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-600/15"
					autoComplete="off"
				/>
				<p className="mt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
					{searchLoading && isSearching
						? "Searching..."
						: isSearching
							? `${displayedUsers.length} match${displayedUsers.length === 1 ? "" : "es"}`
							: `${displayedUsers.length} recent account${displayedUsers.length === 1 ? "" : "s"}`}
				</p>
			</div>

			<div className="space-y-3">
				{displayedUsers.length === 0 ? (
					<div className="rounded-2xl border border-dashed border-neutral-800 bg-black/20 py-8 text-center">
						<p className="text-neutral-500 font-medium italic">
							{isSearching ? "No users match that search." : "No users found."}
						</p>
					</div>
				) : (
					displayedUsers.map((user) => {
						const isCurrentUser = user.id === currentUserId;
						const deleteAllowed = canDeleteUser(user);
						const isExpanded = expandedUserIds[user.id] === true;

						return (
							<article
								key={user.id}
								className="overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950/40"
							>
								<div className="flex items-center justify-between gap-3 p-3.5 sm:p-4">
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap items-center gap-2">
											<Link
												href={`/profile/${user.username}`}
												className="truncate text-sm font-bold text-neutral-100 transition-colors hover:text-amber-200"
											>
												{user.username}
											</Link>
											{isCurrentUser ? (
												<span className="rounded-full border border-neutral-700 bg-neutral-800/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-300">
													You
												</span>
											) : null}
											{user.isAdministrator ? (
												<span className="rounded-full border border-amber-700/70 bg-amber-900/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300">
													Admin
												</span>
											) : null}
											{user.createdViaDiscord ? (
												<span className="rounded-full border border-indigo-700/70 bg-indigo-900/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-300">
													Discord
												</span>
											) : null}
										</div>
										<p className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
											Joined {new Date(user.createdAt).toLocaleDateString()}
										</p>
									</div>

									<button
										type="button"
										onClick={() => toggleExpanded(user.id)}
										className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-neutral-700 bg-black/35 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-300 transition-colors hover:border-neutral-500 hover:text-neutral-100"
										aria-expanded={isExpanded}
									>
										{isExpanded ? (
											<>
												Close <FaChevronUp className="h-3 w-3" />
											</>
										) : (
											<>
												Manage <FaChevronDown className="h-3 w-3" />
											</>
										)}
									</button>
								</div>

								{isExpanded ? (
									<>
										<div className="mx-3 space-y-3 rounded-xl border border-neutral-800 bg-black/30 p-4 sm:mx-4">
											<p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
												<FaUser /> Change Username
											</p>
											<>
												<input
													type="text"
													value={newUsernameDrafts[user.id] ?? ""}
													onChange={(event) =>
														setNewUsernameDrafts((current) => ({
															...current,
															[user.id]: event.target.value,
														}))
													}
													placeholder="New username"
													className="w-full rounded-xl border border-neutral-800 bg-neutral-950/70 px-3.5 py-2.5 text-sm text-neutral-200 placeholder:text-neutral-600 transition-colors focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
													autoComplete="off"
												/>
												<button
													type="button"
													onClick={() => handleUsernameChange(user)}
													disabled={
														actionLoading || newUsernameDrafts[user.id]?.trim() === ""
													}
													className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-blue-900/70 bg-blue-950/40 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-blue-200 transition-colors hover:border-blue-700 hover:bg-blue-900/50 disabled:cursor-not-allowed disabled:opacity-50"
												>
													Change username
												</button>
											</>
										</div>

										<div className="px-3 sm:px-4 pb-4 pt-0">
											<div
												className={`grid grid-cols-1 gap-4 pt-4 ${user.createdViaDiscord ? "" : "xl:grid-cols-2"}`}
											>
												{user.createdViaDiscord ? (
													<div className="rounded-xl border border-neutral-800 bg-black/30 p-4">
														<p className="text-sm leading-relaxed text-neutral-400">
															This account was created with Discord and signs in with
															Discord only. There is no password to reset.
														</p>
													</div>
												) : (
													<div className="space-y-3 rounded-xl border border-neutral-800 bg-black/30 p-4">
														<p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
															<FaKey /> Reset password
														</p>
														<input
															type="password"
															value={passwordDrafts[user.id] ?? ""}
															onChange={(event) =>
																setPasswordDrafts((current) => ({
																	...current,
																	[user.id]: event.target.value,
																}))
															}
															placeholder="New password (min. 6 characters)"
															className="w-full rounded-xl border border-neutral-800 bg-neutral-950/70 px-3.5 py-2.5 text-sm text-neutral-200 placeholder:text-neutral-600 transition-colors focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-600/15"
															autoComplete="new-password"
														/>
														<button
															type="button"
															onClick={() => handlePasswordChange(user)}
															disabled={
																actionLoading ||
																(passwordDrafts[user.id]?.trim().length ?? 0) < 6
															}
															className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-amber-900/70 bg-amber-950/40 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-200 transition-colors hover:border-amber-700 hover:bg-amber-900/40 disabled:cursor-not-allowed disabled:opacity-50"
														>
															Update password
														</button>
													</div>
												)}

												<div className="space-y-3 rounded-xl border border-neutral-800 bg-black/30 p-4">
													<p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
														<FaTrashCan /> Delete account
													</p>
													{deleteAllowed ? (
														<>
															<input
																type="text"
																value={deleteConfirmations[user.id] ?? ""}
																onChange={(event) =>
																	setDeleteConfirmations((current) => ({
																		...current,
																		[user.id]: event.target.value,
																	}))
																}
																placeholder={`Type ${user.username} to confirm`}
																className="w-full rounded-xl border border-neutral-800 bg-neutral-950/70 px-3.5 py-2.5 text-sm text-neutral-200 placeholder:text-neutral-600 transition-colors focus:border-red-800 focus:outline-none focus:ring-2 focus:ring-red-900/20"
																autoComplete="off"
															/>
															<button
																type="button"
																onClick={() => handleDeleteUser(user)}
																disabled={
																	actionLoading ||
																	deleteConfirmations[user.id]?.trim() !== user.username
																}
																className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-red-900/70 bg-red-950/40 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-red-200 transition-colors hover:border-red-700 hover:bg-red-900/50 disabled:cursor-not-allowed disabled:opacity-50"
															>
																Delete account
															</button>
														</>
													) : (
														<p className="text-sm text-neutral-500 leading-relaxed">
															{isCurrentUser
																? "Use your profile settings to delete your own account."
																: "Administrator accounts cannot be deleted from this panel."}
														</p>
													)}
												</div>
											</div>
										</div>
									</>
								) : null}
							</article>
						);
					})
				)}
			</div>
		</section>
	);
}
