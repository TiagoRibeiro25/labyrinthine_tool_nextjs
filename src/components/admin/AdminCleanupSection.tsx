"use client";

import { useRouter } from "next/navigation";
import { FaClockRotateLeft, FaTrashCan } from "react-icons/fa6";
import { ADMIN_CLEANUP_RETENTION_DAYS } from "../../constants/admin";
import { useApi } from "../../hooks/useApi";
import { useToast } from "../../hooks/useToast";

interface CleanupResponse {
	message: string;
	retentionDays: number;
	deletedActivityEvents: number;
	deletedNotifications: number;
}

export default function AdminCleanupSection() {
	const router = useRouter();
	const { execute, loading } = useApi<CleanupResponse>();
	const { success, error } = useToast();

	const handleCleanup = async () => {
		if (
			!window.confirm(
				`Delete activity and notifications older than ${ADMIN_CLEANUP_RETENTION_DAYS} days? This cannot be undone.`
			)
		) {
			return;
		}

		try {
			const result = await execute("/api/admin/cleanup", {
				method: "POST",
				body: JSON.stringify({ retentionDays: ADMIN_CLEANUP_RETENTION_DAYS }),
			});

			success(
				"Cleanup complete",
				`Deleted ${result?.deletedActivityEvents ?? 0} activity events and ${result?.deletedNotifications ?? 0} notifications.`
			);
			router.refresh();
		} catch (err) {
			const message = err instanceof Error ? err.message : "Failed to run cleanup.";
			error("Cleanup failed", message);
		}
	};

	return (
		<section className="mt-6 rounded-2xl border border-amber-900/30 bg-amber-950/10 p-5 sm:p-6">
			<div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
				<div className="max-w-2xl">
					<p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-amber-400">
						<FaClockRotateLeft /> Data cleanup
					</p>
					<h3 className="text-lg font-black uppercase tracking-tight text-neutral-100 sm:text-xl">
						Delete stale activity and notifications
					</h3>
					<p className="mt-2 text-sm leading-relaxed text-neutral-400">
						Remove activity events and notifications older than{" "}
						{ADMIN_CLEANUP_RETENTION_DAYS} days to keep the admin dataset small. This is
						permanent and only affects historical records, not current user data.
					</p>
				</div>

				<button
					onClick={handleCleanup}
					disabled={loading}
					className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-3 rounded-full border border-red-800/70 bg-red-950/40 px-6 py-3 text-sm font-bold uppercase tracking-[0.14em] text-red-200 transition-all duration-300 hover:border-red-500/60 hover:bg-red-900/50 disabled:cursor-not-allowed disabled:opacity-50"
				>
					{loading ? (
						<span className="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
					) : (
						<FaTrashCan className="h-4 w-4" />
					)}
					Delete {ADMIN_CLEANUP_RETENTION_DAYS} Day History
				</button>
			</div>
		</section>
	);
}
