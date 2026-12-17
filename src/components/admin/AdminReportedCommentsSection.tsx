"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { FaTriangleExclamation } from "react-icons/fa6";
import { useApi } from "../../hooks/useApi";
import { useToast } from "../../hooks/useToast";
import type {
	ReportedCommentRow,
	ReportedCommentsPagination,
} from "../../lib/admin-reported-comments";

interface AdminReportedCommentsSectionProps {
	items: ReportedCommentRow[];
	pagination: ReportedCommentsPagination;
}

function formatDate(value: Date): string {
	return value.toLocaleString();
}

export default function AdminReportedCommentsSection({
	items,
	pagination,
}: AdminReportedCommentsSectionProps) {
	const router = useRouter();
	const toast = useToast();
	const { execute, loading } = useApi<{ message: string }>();

	const pageLabel = useMemo(() => {
		return `Page ${pagination.page} of ${pagination.totalPages}`;
	}, [pagination.page, pagination.totalPages]);

	const handleModerationAction = async (
		commentId: string,
		action: "hide" | "delete" | "dismiss",
		message: string
	) => {
		try {
			const result = await execute("/api/admin/reported-comments", {
				method: "PATCH",
				body: JSON.stringify({ commentId, action }),
			});

			toast.success("Report handled", result?.message || message);
			router.refresh();
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : message;
			toast.error("Moderation failed", errorMessage);
		}
	};

	return (
		<section className="mt-6 rounded-2xl border border-red-900/30 bg-red-950/10 p-5 sm:p-6">
			<div className="mb-5 flex flex-col gap-4 border-b border-red-900/20 pb-4 sm:flex-row sm:items-end sm:justify-between">
				<div>
					<p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-red-400">
						<FaTriangleExclamation /> Reported comments
					</p>
					<h3 className="text-lg font-black uppercase tracking-tight text-neutral-100 sm:text-xl">
						Moderation queue
					</h3>
					<p className="mt-2 text-sm leading-relaxed text-neutral-400">
						Review user-submitted reports. Hide, delete, or dismiss reports directly from
						the admin panel.
					</p>
				</div>
				<div className="text-xs font-bold uppercase tracking-[0.14em] text-neutral-500">
					{pagination.totalItems} reported comment{pagination.totalItems === 1 ? "" : "s"}
				</div>
			</div>

			{items.length === 0 ? (
				<div className="rounded-2xl border border-dashed border-neutral-800 bg-black/20 py-10 text-center">
					<p className="font-medium italic text-neutral-500">No reports in the queue.</p>
				</div>
			) : (
				<div className="space-y-4">
					{items.map((item) => (
						<article
							key={item.commentId}
							className="rounded-2xl border border-neutral-800 bg-neutral-950/60 p-4 sm:p-5"
						>
							<div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
								<div className="min-w-0 flex-1 space-y-3">
									<div className="flex flex-wrap items-center gap-2">
										<span className="rounded-full border border-red-800/70 bg-red-900/40 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-red-200">
											{item.reportCount} report{item.reportCount === 1 ? "" : "s"}
										</span>
										{item.comment.isHidden && (
											<span className="rounded-full border border-amber-800/70 bg-amber-900/30 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-200">
												Already hidden
											</span>
										)}
									</div>

									<p className="text-xs font-bold uppercase tracking-[0.14em] text-neutral-500">
										Reported comment by{" "}
										<Link
											href={`/profile/${item.comment.author.username}`}
											className="text-neutral-300 hover:text-white"
										>
											{item.comment.author.username}
										</Link>{" "}
										on{" "}
										<Link
											href={`/profile/${item.comment.profile.username}`}
											className="text-neutral-300 hover:text-white"
										>
											{item.comment.profile.username}
										</Link>
									</p>

									<p className="whitespace-pre-wrap rounded-xl border border-neutral-800 bg-black/30 p-3.5 text-sm leading-relaxed text-neutral-200">
										{item.comment.content}
									</p>

									<div className="flex flex-wrap gap-4 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
										<span>Created {formatDate(item.comment.createdAt)}</span>
										<span>Updated {formatDate(item.comment.updatedAt)}</span>
										{item.latestReason && <span>Latest reason: {item.latestReason}</span>}
									</div>
								</div>

								<div className="flex shrink-0 flex-col gap-2 lg:w-52">
									<button
										type="button"
										disabled={loading}
										onClick={() =>
											void handleModerationAction(
												item.commentId,
												"hide",
												"Comment hidden."
											)
										}
										className="cursor-pointer rounded-full border border-amber-900/70 bg-amber-950/40 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-amber-200 transition-colors hover:border-amber-600 hover:bg-amber-900/50 disabled:cursor-not-allowed disabled:opacity-50"
									>
										Hide
									</button>
									<button
										type="button"
										disabled={loading}
										onClick={() =>
											void handleModerationAction(
												item.commentId,
												"delete",
												"Comment deleted."
											)
										}
										className="cursor-pointer rounded-full border border-red-900/70 bg-red-950/40 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-red-200 transition-colors hover:border-red-600 hover:bg-red-900/50 disabled:cursor-not-allowed disabled:opacity-50"
									>
										Delete
									</button>
									<button
										type="button"
										disabled={loading}
										onClick={() =>
											void handleModerationAction(
												item.commentId,
												"dismiss",
												"Reports dismissed."
											)
										}
										className="cursor-pointer rounded-full border border-neutral-700 bg-black/35 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-neutral-200 transition-colors hover:border-neutral-500 hover:bg-neutral-900 disabled:cursor-not-allowed disabled:opacity-50"
									>
										Dismiss
									</button>
								</div>
							</div>
						</article>
					))}
				</div>
			)}

			<div className="mt-5 flex items-center justify-between gap-3 border-t border-neutral-800/70 pt-4">
				<div className="text-xs font-bold uppercase tracking-[0.14em] text-neutral-500">
					{pageLabel}
				</div>
				<div className="flex gap-2">
					<Link
						href={`/admin?reportedCommentsPage=${Math.max(1, pagination.page - 1)}`}
						aria-disabled={!pagination.hasPreviousPage}
						className={`rounded-full border px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] transition-colors ${
							pagination.hasPreviousPage
								? "border-neutral-700 bg-black/35 text-neutral-300 hover:border-neutral-500 hover:bg-neutral-900"
								: "pointer-events-none border-neutral-800 bg-neutral-950 text-neutral-600"
						}`}
					>
						Previous
					</Link>
					<Link
						href={`/admin?reportedCommentsPage=${Math.min(
							pagination.totalPages,
							pagination.page + 1
						)}`}
						aria-disabled={!pagination.hasNextPage}
						className={`rounded-full border px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] transition-colors ${
							pagination.hasNextPage
								? "border-neutral-700 bg-black/35 text-neutral-300 hover:border-neutral-500 hover:bg-neutral-900"
								: "pointer-events-none border-neutral-800 bg-neutral-950 text-neutral-600"
						}`}
					>
						Next
					</Link>
				</div>
			</div>
		</section>
	);
}
