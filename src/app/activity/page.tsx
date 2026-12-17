"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { FaArrowLeft, FaClockRotateLeft } from "react-icons/fa6";
import PaginationFooter from "../../components/PaginationFooter";
import RealtimeStatusBadge from "../../components/RealtimeStatusBadge";
import { ACTIVITY_PAGE_SIZE } from "../../constants/pagination";
import { REALTIME_TOPICS, type RealtimeStreamSnapshot } from "../../constants/realtime";
import { useApi } from "../../hooks/useApi";
import { useRealtimeStream } from "../../hooks/useRealtimeStream";
import { getUserAvatarUrl } from "../../lib/avatar";

interface ActivityItem {
	id: string;
	actor: {
		id: string;
		username: string;
		profilePictureId: string | null;
		steamAvatarUrl: string | null;
		useSteamAvatar: boolean;
		discordAvatarUrl: string | null;
		useDiscordAvatar: boolean;
	};
	title: string;
	description: string;
	createdAt: string;
}

interface ActivityResponse {
	data: ActivityItem[];
	pagination: {
		page: number;
		limit: number;
		totalItems: number;
		totalPages: number;
		hasNextPage: boolean;
		hasPreviousPage: boolean;
	};
}

export default function ActivityPage() {
	const [currentPage, setCurrentPage] = useState<number>(1);
	const { data, loading, error, execute } = useApi<ActivityResponse>();
	const items = data?.data ?? [];
	const pagination = data?.pagination;
	const currentPageFromApi = pagination?.page ?? currentPage;
	const totalPages = pagination?.totalPages ?? 1;
	const hasPreviousPage = pagination?.hasPreviousPage ?? currentPageFromApi > 1;
	const hasNextPage = pagination?.hasNextPage ?? false;

	const fetchActivity = useCallback(async () => {
		await execute(`/api/activity?page=${currentPage}&limit=${ACTIVITY_PAGE_SIZE}`);
	}, [currentPage, execute]);

	const handleRealtimeUpdate = useCallback(() => {
		if (document.visibilityState !== "visible") {
			return;
		}

		fetchActivity().catch(() => {});
	}, [fetchActivity]);

	const handleRealtimeStreamPayload = useCallback(
		(payload: RealtimeStreamSnapshot) => {
			if (!payload.activity) {
				return;
			}

			handleRealtimeUpdate();
		},
		[handleRealtimeUpdate]
	);

	const { status: realtimeStatus, reconnect: reconnectRealtime } = useRealtimeStream({
		topics: [REALTIME_TOPICS.ACTIVITY],
		onUpdate: handleRealtimeStreamPayload,
	});

	useEffect(() => {
		fetchActivity().catch(() => {});
	}, [fetchActivity]);

	return (
		<main className="min-h-screen text-neutral-200 flex flex-col items-center py-8 sm:py-12 px-4 sm:px-6 relative z-10 selection:bg-neutral-800/50 selection:text-neutral-200">
			<div className="w-full max-w-5xl rounded-3xl bg-[linear-gradient(145deg,rgba(8,11,13,0.95),rgba(20,24,30,0.9))] backdrop-blur-md border border-neutral-800/80 shadow-[0_24px_80px_rgba(0,0,0,0.45)] relative p-4 sm:p-6 lg:p-8 flex flex-col">
				<div className="mb-6">
					<Link
						href="/dashboard"
						className="inline-flex items-center gap-2 rounded-full border border-neutral-700 bg-black/35 px-4 py-2 text-[11px] uppercase tracking-[0.16em] font-semibold text-neutral-300 hover:border-neutral-500 hover:text-neutral-100 transition-colors w-fit"
					>
						<FaArrowLeft /> Return to Safehouse
					</Link>
				</div>

				<div className="mb-8 text-center sm:text-left border-b border-neutral-800/80 pb-6">
					<h1 className="text-3xl sm:text-5xl font-black tracking-tight text-neutral-100 uppercase mb-2 flex items-center justify-center sm:justify-start gap-3">
						<FaClockRotateLeft className="text-cyan-300" />
						Friend Activity
					</h1>
					<p className="text-sm text-neutral-400 font-medium tracking-wide">
						Live updates from your friends&apos; collection and puzzle progress.
					</p>
					<div className="mt-2">
						<RealtimeStatusBadge
							status={realtimeStatus}
							onReconnect={reconnectRealtime}
						/>
					</div>
				</div>

				{loading && (
					<div className="w-full py-12 text-center text-xs font-bold uppercase tracking-[0.16em] text-neutral-500">
						Loading activity...
					</div>
				)}

				{error && !loading && (
					<div className="w-full rounded-2xl border border-red-900/60 bg-red-950/30 px-4 py-6 text-center text-xs font-bold uppercase tracking-[0.14em] text-red-400">
						{error}
					</div>
				)}

				{!loading && !error && items.length === 0 && (
					<div className="w-full rounded-2xl border border-dashed border-neutral-800 bg-black/20 py-12 text-center">
						<p className="font-medium italic text-neutral-500">
							No recent friend activity yet.
						</p>
					</div>
				)}

				{!loading && !error && items.length > 0 && (
					<div className="space-y-3">
						{items.map((item) => (
							<div
								key={item.id}
								className="flex items-start gap-4 rounded-2xl border border-neutral-800 bg-black/30 p-4 transition-colors hover:border-neutral-700 hover:bg-neutral-900/50"
							>
								<Link
									href={`/profile/${item.actor.username}`}
									className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-neutral-700 bg-neutral-950 shadow-md"
								>
									<Image
										src={getUserAvatarUrl(item.actor)}
										alt={item.actor.username}
										fill
										className="object-cover"
										sizes="120px"
									/>
								</Link>

								<div className="min-w-0 flex-1">
									<Link
										href={`/profile/${item.actor.username}`}
										className="text-sm font-bold uppercase tracking-[0.14em] text-neutral-200 transition-colors hover:text-white"
									>
										{item.actor.username}
									</Link>
									<p className="mt-1 text-sm text-neutral-200">{item.title}</p>
									<p className="mt-1 text-xs leading-relaxed text-neutral-500">
										{item.description}
									</p>
									<p className="mt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-600">
										{new Date(item.createdAt).toLocaleString()}
									</p>
								</div>
							</div>
						))}

						<PaginationFooter
							currentPage={currentPageFromApi}
							totalPages={totalPages}
							hasPreviousPage={hasPreviousPage}
							hasNextPage={hasNextPage}
							loading={loading}
							onPageChange={setCurrentPage}
						/>
					</div>
				)}
			</div>
		</main>
	);
}
