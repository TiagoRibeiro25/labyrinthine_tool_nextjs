"use client";

import { signOut } from "next-auth/react";
import { useRef } from "react";
import { createPortal } from "react-dom";
import { FaXmark } from "react-icons/fa6";
import { useOnClickOutside } from "../hooks/useOnClickOutside";

interface LogoutConfirmModalProps {
	isOpen: boolean;
	onClose: () => void;
}

export default function LogoutConfirmModal({ isOpen, onClose }: LogoutConfirmModalProps) {
	const modalRef = useRef<HTMLDivElement>(null);

	useOnClickOutside(modalRef, onClose);

	if (!isOpen) {
		return null;
	}

	return createPortal(
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
			<div
				ref={modalRef}
				className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-neutral-800 bg-[linear-gradient(150deg,rgba(10,13,15,0.98),rgba(24,16,16,0.96))] p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.7)] sm:p-8"
				role="dialog"
				aria-modal="true"
				aria-labelledby="logout-confirm-title"
			>
				<div
					aria-hidden
					className="pointer-events-none absolute -top-20 left-1/2 h-40 w-64 -translate-x-1/2 rounded-full bg-red-500/10 blur-3xl"
				/>

				<button
					type="button"
					onClick={onClose}
					className="absolute right-4 top-4 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-neutral-800 bg-black/40 text-neutral-400 transition-colors hover:border-neutral-600 hover:text-neutral-100"
					aria-label="Close logout confirmation"
				>
					<FaXmark className="h-4 w-4" />
				</button>

				<span className="relative mx-auto mb-5 inline-flex items-center rounded-full border border-red-900/50 bg-red-950/40 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-red-300/90">
					Sign out
				</span>

				<h2
					id="logout-confirm-title"
					className="relative mb-3 text-xl font-black uppercase tracking-tight text-neutral-100 sm:text-2xl"
				>
					Leave the Safehouse?
				</h2>

				<p className="relative mb-8 text-sm leading-relaxed text-neutral-400">
					Are you sure you want to step back into the fog? You will need to sign in again.
				</p>

				<div className="relative flex gap-3">
					<button
						type="button"
						onClick={onClose}
						className="flex-1 cursor-pointer rounded-full border border-neutral-700 bg-black/35 px-5 py-3 text-sm font-bold uppercase tracking-[0.14em] text-neutral-300 transition-all duration-300 hover:border-neutral-500 hover:bg-neutral-900 hover:text-neutral-100"
					>
						Stay
					</button>
					<button
						type="button"
						onClick={() => signOut({ callbackUrl: "/" })}
						className="flex-1 cursor-pointer rounded-full border border-red-800/70 bg-red-950/60 px-5 py-3 text-sm font-bold uppercase tracking-[0.14em] text-red-200 transition-all duration-300 hover:border-red-500/60 hover:bg-red-900/70"
					>
						Leave
					</button>
				</div>
			</div>
		</div>,
		document.body
	);
}
