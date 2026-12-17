"use client";

import { createPortal } from "react-dom";
import { useRef } from "react";
import { FaXmark } from "react-icons/fa6";
import { useOnClickOutside } from "../../hooks/useOnClickOutside";

export type ProfileCommentActionModalState =
	| {
			type: "edit";
			commentId: string;
			originalContent: string;
			input: string;
			error: string;
			submitting: boolean;
	  }
	| {
			type: "delete";
			commentId: string;
			error: string;
			submitting: boolean;
	  }
	| {
			type: "report";
			commentId: string;
			input: string;
			error: string;
			submitting: boolean;
	  };

interface ProfileCommentActionModalProps {
	state: ProfileCommentActionModalState | null;
	onClose: () => void;
	onConfirm: () => void;
	onInputChange: (value: string) => void;
	commentMaxLength: number;
	reportReasonMaxLength: number;
}

export default function ProfileCommentActionModal({
	state,
	onClose,
	onConfirm,
	onInputChange,
	commentMaxLength,
	reportReasonMaxLength,
}: ProfileCommentActionModalProps) {
	const modalRef = useRef<HTMLDivElement>(null);

	useOnClickOutside(modalRef, () => {
		if (!state || state.submitting) {
			return;
		}

		onClose();
	});

	if (!state || typeof document === "undefined") {
		return null;
	}

	const title =
		state.type === "edit"
			? "Edit Comment"
			: state.type === "delete"
				? "Delete Comment"
				: "Report Comment";

	const description =
		state.type === "edit"
			? "Update your wall message below."
			: state.type === "delete"
				? "This will permanently remove the comment from the wall."
				: "Tell us why this comment should be reviewed.";

	return createPortal(
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
			<div
				ref={modalRef}
				className="relative w-full max-w-md overflow-hidden rounded-3xl border border-neutral-800 bg-[linear-gradient(150deg,rgba(10,13,15,0.98),rgba(18,25,27,0.96))] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.7)] sm:p-7"
			>
				<button
					onClick={onClose}
					disabled={state.submitting}
					className="absolute right-4 top-4 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-neutral-800 bg-black/40 text-neutral-400 transition-colors hover:border-neutral-600 hover:text-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
					aria-label="Close dialog"
				>
					<FaXmark className="h-4 w-4" />
				</button>

				<span className="inline-flex items-center rounded-full border border-neutral-700 bg-black/35 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
					{state.type === "delete" ? "Destructive action" : "Comment details"}
				</span>

				<h2 className="mt-4 text-xl font-black uppercase tracking-tight text-neutral-100">
					{title}
				</h2>

				<p className="mt-2 text-sm leading-relaxed text-neutral-400">{description}</p>

				{(state.type === "edit" || state.type === "report") && (
					<div className="mb-4 mt-5 space-y-2">
						<textarea
							value={state.input}
							onChange={(event) => onInputChange(event.target.value)}
							disabled={state.submitting}
							rows={state.type === "edit" ? 4 : 3}
							maxLength={state.type === "edit" ? commentMaxLength : reportReasonMaxLength}
							className="w-full resize-none rounded-2xl border border-neutral-800 bg-neutral-950/70 px-4 py-3 text-sm text-neutral-100 placeholder:text-neutral-600 transition-colors focus:border-neutral-500 focus:outline-none focus:ring-2 focus:ring-neutral-500/15"
						/>
						<p className="text-right text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-600">
							{state.input.length}/
							{state.type === "edit" ? commentMaxLength : reportReasonMaxLength}
						</p>
					</div>
				)}

				{state.error && (
					<div className="mb-4 rounded-2xl border border-red-900/60 bg-red-950/40 px-4 py-3 text-xs font-medium text-red-200">
						{state.error}
					</div>
				)}

				<div className="mt-5 flex gap-3">
					<button
						onClick={onClose}
						disabled={state.submitting}
						className="flex-1 cursor-pointer rounded-full border border-neutral-700 bg-black/35 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-neutral-300 transition-all duration-300 hover:border-neutral-500 hover:bg-neutral-900 hover:text-neutral-100 disabled:cursor-not-allowed disabled:opacity-50"
					>
						Cancel
					</button>
					<button
						onClick={onConfirm}
						disabled={state.submitting}
						className={`flex-1 cursor-pointer rounded-full px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-50 ${
							state.type === "delete"
								? "border border-red-800/70 bg-red-950/60 text-red-200 hover:border-red-500/60 hover:bg-red-900/70"
								: "border border-neutral-600 bg-neutral-100 text-neutral-950 hover:border-white hover:bg-white"
						}`}
					>
						{state.submitting
							? "Working..."
							: state.type === "edit"
								? "Save"
								: state.type === "delete"
									? "Delete"
									: "Submit Report"}
					</button>
				</div>
			</div>
		</div>,
		document.body
	);
}
