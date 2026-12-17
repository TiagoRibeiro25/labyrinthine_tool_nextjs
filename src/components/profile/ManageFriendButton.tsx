"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";
import { FaCheck, FaXmark, FaUserXmark } from "react-icons/fa6";
import { createPortal } from "react-dom";
import { useApi } from "../../hooks/useApi";
import { useToast } from "../../hooks/useToast";
import { useDisclosure } from "../../hooks/useDisclosure";
import { useOnClickOutside } from "../../hooks/useOnClickOutside";

interface ManageFriendButtonProps {
	requestId: string;
	action: "accept" | "reject" | "remove";
	label?: string;
}

export default function ManageFriendButton({
	requestId,
	action,
	label,
}: ManageFriendButtonProps) {
	const router = useRouter();
	const { loading, execute } = useApi();
	const { success, error } = useToast();
	const {
		isOpen: isRemoveModalOpen,
		open: openRemoveModal,
		close: closeRemoveModal,
	} = useDisclosure();
	const removeModalRef = useRef<HTMLDivElement>(null);

	useOnClickOutside(removeModalRef, closeRemoveModal);

	const handleAction = async () => {
		try {
			await execute("/api/friends", {
				method: "POST",
				body: JSON.stringify({
					action,
					requestId,
				}),
			});

			const actionLabel =
				action === "accept" ? "accepted" : action === "reject" ? "rejected" : "removed";
			success("Action completed", `Friend request ${actionLabel}.`);

			// Instantly refresh the server component to reflect the new state
			router.refresh();
		} catch (err) {
			const message =
				err instanceof Error ? err.message : "Failed to manage friend action.";
			error("Action failed", message);
			console.error("Failed to manage friend action:", err);
		}
	};

	let icon = null;
	const baseStyles =
		"inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-3 py-2 sm:px-4 sm:py-2 font-bold text-[10px] sm:text-xs uppercase tracking-[0.14em] border transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-50";
	let colorStyles = "";

	if (action === "accept") {
		icon = <FaCheck className="h-3 w-3 sm:h-4 sm:w-4" />;
		colorStyles =
			"border-emerald-700/50 bg-emerald-950/30 text-emerald-300 hover:border-emerald-500/70 hover:bg-emerald-900/40 hover:text-emerald-200";
	} else if (action === "reject") {
		icon = <FaXmark className="h-3 w-3 sm:h-4 sm:w-4" />;
		colorStyles =
			"border-neutral-800 bg-black/25 text-red-400 hover:border-red-900 hover:bg-red-950/40 hover:text-red-300";
	} else if (action === "remove") {
		icon = <FaUserXmark className="h-3 w-3 sm:h-4 sm:w-4" />;
		colorStyles =
			"border-neutral-800 bg-black/25 text-red-400 hover:border-red-900 hover:bg-red-950/40 hover:text-red-300";
	}

	if (action === "remove") {
		return (
			<>
				<button
					onClick={openRemoveModal}
					disabled={loading}
					className={`${baseStyles} ${colorStyles}`}
					title={action.charAt(0).toUpperCase() + action.slice(1)}
				>
					{loading ? (
						<span className="h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent sm:h-4 sm:w-4" />
					) : (
						icon
					)}
					{label && <span>{label}</span>}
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
									Are you sure you want to remove this friend?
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
											handleAction();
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
	}

	return (
		<button
			onClick={handleAction}
			disabled={loading}
			className={`${baseStyles} ${colorStyles}`}
			title={action.charAt(0).toUpperCase() + action.slice(1)}
		>
			{loading ? (
				<span className="h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent sm:h-4 sm:w-4" />
			) : (
				icon
			)}
			{label && <span>{label}</span>}
		</button>
	);
}
