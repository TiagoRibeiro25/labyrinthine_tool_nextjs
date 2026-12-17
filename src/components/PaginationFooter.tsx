"use client";

interface PaginationFooterProps {
	currentPage: number;
	totalPages: number;
	hasPreviousPage: boolean;
	hasNextPage: boolean;
	loading: boolean;
	onPageChange: (page: number) => void;
}

export default function PaginationFooter({
	currentPage,
	totalPages,
	hasPreviousPage,
	hasNextPage,
	loading,
	onPageChange,
}: PaginationFooterProps) {
	return (
		<div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-800/80 pt-4">
			<button
				type="button"
				onClick={() => onPageChange(Math.max(1, currentPage - 1))}
				disabled={loading || !hasPreviousPage}
				className="cursor-pointer rounded-full border border-neutral-700 bg-black/35 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-neutral-300 transition-colors hover:border-neutral-500 hover:bg-neutral-900 disabled:cursor-not-allowed disabled:opacity-40"
			>
				Previous
			</button>

			<div className="text-xs font-bold uppercase tracking-[0.14em] text-neutral-500">
				Page {currentPage} of {totalPages}
			</div>

			<button
				type="button"
				onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
				disabled={loading || !hasNextPage}
				className="cursor-pointer rounded-full border border-neutral-700 bg-black/35 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-neutral-300 transition-colors hover:border-neutral-500 hover:bg-neutral-900 disabled:cursor-not-allowed disabled:opacity-40"
			>
				Next
			</button>
		</div>
	);
}
