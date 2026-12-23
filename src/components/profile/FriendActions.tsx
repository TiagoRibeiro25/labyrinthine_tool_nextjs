"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { FaBan, FaUserPlus, FaUserXmark, FaXmark } from "react-icons/fa6";
import { createPortal } from "react-dom";
import { useApi } from "../../hooks/useApi";
import { useToast } from "../../hooks/useToast";
import { useDisclosure } from "../../hooks/useDisclosure";
import { useOnClickOutside } from "../../hooks/useOnClickOutside";

type FriendStatus = "none" | "pending_sent" | "pending_received" | "friends";

interface FriendActionsProps {
	targetUsername: string;
	initialStatus: FriendStatus;
	initialRequestId?: string | null;
	initialIsBlocked?: boolean;
	isBlockedByTarget?: boolean;
}

const ACTION_BUTTON_BASE =
	"mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold uppercase tracking-[0.14em] transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-50";

export default function FriendActions({
	targetUsername,
	initialStatus,
	initialRequestId = null,
	initialIsBlocked = false,
	isBlockedByTarget = false,
}: FriendActionsProps) {
	const router = useRouter();
	const [status, setStatus] = useState<FriendStatus>(initialStatus);
	const [requestId, setRequestId] = useState<string | null>(initialRequestId);
	const [isBlocked, setIsBlocked] = useState<boolean>(initialIsBlocked);
	const { loading, error, execute } = useApi();
	const { success: showSuccess, error: showError } = useToast();
	const {
		isOpen: isRemoveModalOpen,
		open: openRemoveModal,
		close: closeRemoveModal,
	} = useDisclosure();
	const removeModalRef = useRef<HTMLDivElement>(null);

	useOnClickOutside(removeModalRef, closeRemoveModal);

	const handleAction = async (action: "add" | "accept" | "reject" | "remove") => {
		try {
			await execute("/api/friends", {
				method: "POST",
				body: JSON.stringify({
					action,
					receiverUsername: targetUsername,
					...(requestId ? { requestId } : {}),
				}),
			});

			if (action === "add") {
				setStatus("pending_sent");
				showSuccess("Friend request sent", `Request sent to ${targetUsername}.`);
			} else if (action === "accept") {
				setStatus("friends");
				showSuccess(
					"Friend request accepted",
					`You are now friends with ${targetUsername}.`
				);
			} else if (action === "reject" || action === "remove") {
				setStatus("none");
				setRequestId(null);
				showSuccess(
					action === "reject" ? "Friend request rejected" : "Friend removed",
					action === "reject"
						? `You rejected ${targetUsername}'s request.`
						: `${targetUsername} was removed from your friends.`
				);
			}

			router.refresh();
		} catch (err) {
			const message =
				err instanceof Error ? err.message : "Could not complete the friend action.";
			showError("Action failed", message);
		}
	};

	const handleBlockToggle = async () => {
		const action = isBlocked ? "unblock" : "block";

		try {
			await execute("/api/blocks", {
				method: "POST",
				body: JSON.stringify({ action, username: targetUsername }),
			});

			if (action === "block") {
				setIsBlocked(true);
				setStatus("none");
				setRequestId(null);
				showSuccess("User blocked", `${targetUsername} can no longer interact with you.`);
			} else {
				setIsBlocked(false);
				showSuccess("User unblocked", `${targetUsername} can interact with you again.`);
			}

			router.refresh();
		} catch (err) {
			const message =
				err instanceof Error ? err.message : "Could not update the block status.";
			showError("Action failed", message);
		}
	};

	const renderFriendControl = () => {
		if (isBlockedByTarget && !isBlocked) {
			return (
				<p className="mt-4 rounded-2xl border border-neutral-800 bg-black/25 px-4 py-3 text-center text-xs font-bold uppercase tracking-[0.14em] text-neutral-500">
					This user is not accepting interactions.
				</p>
			);
		}

		if (isBlocked) {
			return (
				<p className="mt-4 rounded-2xl border border-red-900/50 bg-red-950/30 px-4 py-3 text-center text-xs font-bold uppercase tracking-[0.14em] text-red-300">
					You have blocked this user.
				</p>
			);
		}

		if (status === "none") {
			return (
				<button
					onClick={() => handleAction("add")}
					disabled={loading}
					className={`${ACTION_BUTTON_BASE} border border-neutral-700 bg-black/35 text-neutral-200 hover:-translate-y-0.5 hover:border-neutral-500 hover:bg-neutral-900 hover:text-white`}
				>
					<FaUserPlus className="h-4 w-4" />
					{loading ? "Sending..." : "Add Friend"}
				</button>
			);
		}

		if (status === "pending_sent") {
			return (
				<button
					onClick={() => handleAction("remove")}
					disabled={loading}
					className={`${ACTION_BUTTON_BASE} border border-neutral-800 bg-black/25 text-neutral-400 hover:border-red-900 hover:bg-red-950/40 hover:text-red-300`}
				>
					{loading ? "Canceling..." : "Cancel Request"}
				</button>
			);
		}

		if (status === "pending_received") {
			return (
				<div className="mt-4 flex w-full gap-3">
					<button
						onClick={() => handleAction("accept")}
						disabled={loading}
						className="flex flex-1 cursor-pointer items-center justify-center rounded-full border border-emerald-700/50 bg-emerald-950/30 px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-emerald-300 transition-all duration-300 hover:border-emerald-500/70 hover:bg-emerald-900/40 hover:text-emerald-200 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
					>
						Accept
					</button>
					<button
						onClick={() => handleAction("reject")}
						disabled={loading}
						className="flex flex-1 cursor-pointer items-center justify-center rounded-full border border-neutral-800 bg-black/25 px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-red-400 transition-all duration-300 hover:border-red-900 hover:bg-red-950/40 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
					>
						Reject
					</button>
				</div>
			);
		}

		return (
			<>
				<button
					onClick={openRemoveModal}
					disabled={loading}
					className={`${ACTION_BUTTON_BASE} border border-neutral-800 bg-black/25 text-neutral-400 hover:border-red-900 hover:bg-red-950/40 hover:text-red-300`}
				>
					<FaUserXmark className="h-4 w-4" />
					{loading ? "Removing..." : "Remove Friend"}
				</button>

				{isRemoveModalOpen &&
					createPortal(
						<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
							<div
								ref={removeModalRef}
								className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-neutral-800 bg-[linear-gradient(150deg,rgba(10,13,15,0.98),rgba(24,16,16,0.96))] p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.7)] sm:p-8"
							>
								<div
									aria-hidden
									className="pointer-events-none absolute -top-20 left-1/2 h-40 w-64 -translate-x-1/2 rounded-full bg-red-500/10 blur-3xl"
								/>

								<button
									onClick={closeRemoveModal}
									className="absolute right-4 top-4 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-neutral-800 bg-black/40 text-neutral-400 transition-colors hover:border-neutral-600 hover:text-neutral-100"
									aria-label="Close remove friend confirmation"
								>
									<FaXmark className="h-4 w-4" />
								</button>

								<span className="relative mx-auto mb-5 inline-flex items-center rounded-full border border-red-900/50 bg-red-950/40 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-red-300/90">
									Remove friend
								</span>

								<h2 className="relative mb-3 text-xl font-black uppercase tracking-tight text-neutral-100 sm:text-2xl">
									Remove Friend?
								</h2>

								<p className="relative mb-8 text-sm leading-relaxed text-neutral-400">
									Are you sure you want to remove{" "}
									<span className="font-bold text-neutral-200">{targetUsername}</span>{" "}
									from your friends?
								</p>

								<div className="relative flex gap-3">
									<button
										onClick={closeRemoveModal}
										className="flex-1 cursor-pointer rounded-full border border-neutral-700 bg-black/35 px-5 py-3 text-sm font-bold uppercase tracking-[0.14em] text-neutral-300 transition-all duration-300 hover:border-neutral-500 hover:bg-neutral-900 hover:text-neutral-100"
									>
										Keep
									</button>
									<button
										onClick={() => {
											closeRemoveModal();
											handleAction("remove");
										}}
										disabled={loading}
										className="flex-1 cursor-pointer rounded-full border border-red-800/70 bg-red-950/60 px-5 py-3 text-sm font-bold uppercase tracking-[0.14em] text-red-200 transition-all duration-300 hover:border-red-500/60 hover:bg-red-900/70 disabled:cursor-not-allowed disabled:opacity-50"
									>
										Remove
									</button>
								</div>
							</div>
						</div>,
						document.body
					)}
			</>
		);
	};

	return (
		<>
			{error ? (
				<div className="mt-4 rounded-2xl border border-red-900/50 bg-red-950/30 px-4 py-3 text-center text-xs font-bold uppercase tracking-[0.14em] text-red-300">
					{error}
				</div>
			) : (
				renderFriendControl()
			)}

			<button
				onClick={handleBlockToggle}
				disabled={loading}
				className={`${ACTION_BUTTON_BASE} border text-xs ${
					isBlocked
						? "border-neutral-700 bg-neutral-900/70 text-neutral-200 hover:border-neutral-500 hover:text-white"
						: "border-red-900/50 bg-black/25 text-red-300 hover:border-red-700 hover:bg-red-950/40"
				}`}
			>
				<FaBan className="h-3.5 w-3.5" />
				{loading
					? isBlocked
						? "Unblocking..."
						: "Blocking..."
					: isBlocked
						? "Unblock User"
						: "Block User"}
			</button>
		</>
	);
}
