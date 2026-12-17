"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { FaBell, FaCheck, FaXmark } from "react-icons/fa6";
import { REALTIME_TOPICS, type RealtimeStreamSnapshot } from "../constants/realtime";
import { useApi } from "../hooks/useApi";
import { useOnClickOutside } from "../hooks/useOnClickOutside";
import { useRealtimeStream } from "../hooks/useRealtimeStream";
import RealtimeStatusBadge from "./RealtimeStatusBadge";

interface NotificationPreview {
	id: string;
	title: string;
	message: string;
	href: string | null;
	isRead: boolean;
	createdAt: string;
	actor: {
		id: string;
		username: string;
		profilePictureId: string | null;
		discordAvatarUrl: string | null;
		useDiscordAvatar: boolean;
	} | null;
}

interface NotificationsResponse {
	data: NotificationPreview[];
	unreadCount: number;
}

export default function NotificationsCenter() {
	const pathname = usePathname();
	const [isOpen, setIsOpen] = useState<boolean>(false);
	const [streamUnreadCount, setStreamUnreadCount] = useState<number | null>(null);
	const panelRef = useRef<HTMLDivElement>(null);
	const hasLoadedListRef = useRef(false);
	const { data, loading, execute, setData } = useApi<NotificationsResponse>();
	const { execute: executeMarkRead } = useApi<{ message: string }>();
	const notifications = data?.data ?? [];
	const unreadCount = data?.unreadCount ?? streamUnreadCount ?? 0;

	useOnClickOutside(panelRef, () => setIsOpen(false));

	const refresh = useCallback(async () => {
		try {
			await execute("/api/notifications?limit=12");
			hasLoadedListRef.current = true;
		} catch {
			// Ignore fetch errors for floating center.
		}
	}, [execute]);

	const handleRealtimeStreamPayload = useCallback(
		(payload: RealtimeStreamSnapshot) => {
			if (!payload.notifications) {
				return;
			}

			setStreamUnreadCount(payload.notifications.unreadCount);

			if (document.visibilityState !== "visible") {
				return;
			}

			if (isOpen || hasLoadedListRef.current) {
				refresh().catch(() => {});
			}
		},
		[isOpen, refresh]
	);

	const { status: realtimeStatus, reconnect: reconnectRealtime } = useRealtimeStream({
		topics: [REALTIME_TOPICS.NOTIFICATIONS],
		onUpdate: handleRealtimeStreamPayload,
		enabled: pathname !== "/notifications",
	});

	const applyMarkReadLocally = useCallback(
		(notificationId?: string) => {
			setData((previous) => {
				if (!previous) {
					return previous;
				}

				if (!notificationId) {
					return {
						...previous,
						unreadCount: 0,
						data: previous.data.map((item) => ({ ...item, isRead: true })),
					};
				}

				const wasUnread = previous.data.some(
					(item) => item.id === notificationId && !item.isRead
				);

				return {
					...previous,
					unreadCount: wasUnread
						? Math.max(0, previous.unreadCount - 1)
						: previous.unreadCount,
					data: previous.data.map((item) =>
						item.id === notificationId ? { ...item, isRead: true } : item
					),
				};
			});

			setStreamUnreadCount((previous) => {
				if (previous === null) {
					return previous;
				}

				if (!notificationId) {
					return 0;
				}

				return Math.max(0, previous - 1);
			});
		},
		[setData]
	);

	const markAllRead = async () => {
		try {
			await executeMarkRead("/api/notifications", {
				method: "PATCH",
				body: JSON.stringify({ markAll: true }),
			});
			applyMarkReadLocally();
		} catch {
			// Keep UX resilient if the request fails.
		}
	};

	const markOneRead = async (notificationId: string) => {
		try {
			await executeMarkRead("/api/notifications", {
				method: "PATCH",
				body: JSON.stringify({ notificationId }),
			});
			applyMarkReadLocally(notificationId);
		} catch {
			// Keep UX resilient if the request fails.
		}
	};

	useEffect(() => {
		if (!isOpen) {
			return;
		}

		refresh().catch(() => {});
	}, [isOpen, refresh]);

	if (pathname === "/notifications") {
		return null;
	}

	return (
		<div className="fixed right-4 top-4 z-40 sm:right-5 sm:top-5">
			<button
				type="button"
				onClick={() => setIsOpen((prev) => !prev)}
				className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-neutral-700 bg-black/80 text-neutral-300 shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md transition-all duration-300 hover:border-neutral-400 hover:text-white"
				aria-label="Open notifications"
			>
				<FaBell className="h-4 w-4" />
				{unreadCount > 0 && (
					<span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border border-black bg-amber-500 px-1 text-[10px] font-black text-black">
						{unreadCount > 99 ? "99+" : unreadCount}
					</span>
				)}
			</button>

			{isOpen && (
				<div
					ref={panelRef}
					className="absolute right-0 mt-3 w-[min(92vw,24rem)] overflow-hidden rounded-2xl border border-neutral-800/80 bg-neutral-950/95 shadow-[0_24px_70px_rgba(0,0,0,0.7)] backdrop-blur-xl"
				>
					<div className="flex items-center justify-between gap-3 border-b border-neutral-800/80 px-4 py-3.5">
						<div>
							<p className="text-xs font-bold uppercase tracking-[0.16em] text-neutral-200">
								Notifications
							</p>
							<p className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-500">
								{unreadCount} unread
							</p>
							<div className="mt-1.5">
								<RealtimeStatusBadge
									status={realtimeStatus}
									onReconnect={reconnectRealtime}
								/>
							</div>
						</div>
						<div className="flex items-center gap-2">
							<button
								type="button"
								onClick={markAllRead}
								className="cursor-pointer rounded-full border border-neutral-700 bg-black/40 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-300 transition-colors hover:border-neutral-500 hover:bg-neutral-900 hover:text-neutral-100"
							>
								Mark all
							</button>
							<button
								type="button"
								onClick={() => setIsOpen(false)}
								className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-neutral-800 bg-black/40 text-neutral-400 transition-colors hover:border-neutral-600 hover:text-neutral-100"
								aria-label="Close notifications"
							>
								<FaXmark className="h-3.5 w-3.5" />
							</button>
						</div>
					</div>

					<div className="max-h-96 overflow-y-auto">
						{loading && (
							<div className="py-10 text-center text-xs font-bold uppercase tracking-[0.16em] text-neutral-500">
								Loading...
							</div>
						)}

						{!loading && notifications.length === 0 && (
							<div className="px-4 py-10 text-center text-xs font-bold uppercase tracking-[0.16em] text-neutral-500">
								All quiet in the fog.
							</div>
						)}

						{!loading && notifications.length > 0 && (
							<div className="divide-y divide-neutral-800/70">
								{notifications.map((notification) => {
									const content = (
										<div
											className={`px-4 py-3.5 transition-colors ${
												notification.isRead ? "bg-transparent" : "bg-neutral-900/60"
											}`}
										>
											<div className="flex items-start justify-between gap-2">
												<div className="min-w-0">
													<p className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-200">
														{notification.title}
													</p>
													<p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-400">
														{notification.message}
													</p>
													<p className="mt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-600">
														{new Date(notification.createdAt).toLocaleString()}
													</p>
												</div>
												{!notification.isRead && (
													<button
														type="button"
														onClick={(event) => {
															event.preventDefault();
															event.stopPropagation();
															markOneRead(notification.id).catch(() => {});
														}}
														className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-neutral-700 bg-black/40 text-neutral-400 transition-colors hover:border-emerald-600 hover:text-emerald-400"
														aria-label="Mark notification as read"
													>
														<FaCheck className="h-3 w-3" />
													</button>
												)}
											</div>
										</div>
									);

									if (notification.href) {
										return (
											<Link
												key={notification.id}
												href={notification.href}
												onClick={() => {
													if (!notification.isRead) {
														markOneRead(notification.id).catch(() => {});
													}
													setIsOpen(false);
												}}
												className="block transition-colors hover:bg-neutral-900/50"
											>
												{content}
											</Link>
										);
									}

									return <div key={notification.id}>{content}</div>;
								})}
							</div>
						)}
					</div>

					<div className="border-t border-neutral-800/80 p-3">
						<Link
							href="/notifications"
							onClick={() => setIsOpen(false)}
							className="block rounded-full border border-neutral-700 bg-black/40 px-4 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-300 transition-colors hover:border-neutral-500 hover:bg-neutral-900 hover:text-neutral-100"
						>
							Open Notifications Center
						</Link>
					</div>
				</div>
			)}
		</div>
	);
}
