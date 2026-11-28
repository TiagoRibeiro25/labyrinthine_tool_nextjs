"use client";

import {
	memo,
	useCallback,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
	useTransition,
	type CSSProperties,
} from "react";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { FaFilter, FaMagnifyingGlass, FaSliders, FaXmark } from "react-icons/fa6";
import { categories } from "../lib/cosmetics";
import type { CosmeticItem } from "../lib/cosmetics";
import { useApi } from "../hooks/useApi";
import { useToast } from "../hooks/useToast";
import CosmeticCategorySection, {
	cosmeticCardGridClassName,
} from "./cosmetics/CosmeticCategorySection";
import WardrobeSidebar from "./cosmetics/WardrobeSidebar";

interface CosmeticsTrackerProps {
	initialUnlockedIds: number[];
}

type VisibilityFilter = "all" | "unlocked" | "locked";

interface RenderableCategory {
	categoryName: string;
	filteredItems: CosmeticItem[];
	categoryUnlockedCount: number;
}

const totalCosmetics = Object.values(categories).flat().length;

export default function CosmeticsTracker({ initialUnlockedIds }: CosmeticsTrackerProps) {
	const [unlockedIds, setUnlockedIds] = useState<Set<number>>(
		() => new Set(initialUnlockedIds)
	);
	const [draftUnlockedIds, setDraftUnlockedIds] = useState<Set<number>>(
		() => new Set(initialUnlockedIds)
	);
	const [activeFilter, setActiveFilter] = useState<string>("All");
	const [activeTypeFilter, setActiveTypeFilter] = useState<string>("All");
	const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>("all");
	const [filterSearchQuery, setFilterSearchQuery] = useState<string>("");
	const [filterResetKey, setFilterResetKey] = useState<number>(0);
	const [isSaving, setIsSaving] = useState(false);
	const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
	const [, startTransition] = useTransition();
	const { execute } = useApi();
	const { success, error: toastError } = useToast();

	const isUnlocked = useCallback(
		(id: number) => draftUnlockedIds.has(id),
		[draftUnlockedIds]
	);
	const pendingIds = useMemo(() => {
		const changed = new Set<number>();
		for (const id of unlockedIds) {
			if (!draftUnlockedIds.has(id)) changed.add(id);
		}
		for (const id of draftUnlockedIds) {
			if (!unlockedIds.has(id)) changed.add(id);
		}
		return changed;
	}, [draftUnlockedIds, unlockedIds]);
	const isLoading = useCallback(
		(id: number) => isSaving && pendingIds.has(id),
		[isSaving, pendingIds]
	);

	const toggleCosmetic = useCallback(
		(id: number) => {
			if (isSaving) return;
			setDraftUnlockedIds((prev) => {
				const next = new Set(prev);
				if (next.has(id)) next.delete(id);
				else next.add(id);
				return next;
			});
		},
		[isSaving]
	);

	const toggleCategory = useCallback(
		(items: CosmeticItem[], action: "unlock" | "lock") => {
			if (isSaving) return;
			setDraftUnlockedIds((prev) => {
				const next = new Set(prev);
				for (const item of items) {
					if (action === "unlock") next.add(item.id);
					else next.delete(item.id);
				}
				return next;
			});
		},
		[isSaving]
	);

	const cancelChanges = useCallback(() => {
		setDraftUnlockedIds(new Set(unlockedIds));
	}, [unlockedIds]);

	const applyChanges = useCallback(async () => {
		if (isSaving || pendingIds.size === 0) return;
		const unlockIds = [...pendingIds].filter((id) => draftUnlockedIds.has(id));
		const lockIds = [...pendingIds].filter((id) => !draftUnlockedIds.has(id));
		setIsSaving(true);

		try {
			await execute("/api/cosmetics/toggle", {
				method: "POST",
				body: JSON.stringify({ unlockIds, lockIds }),
			});
			startTransition(() => {
				setUnlockedIds(new Set(draftUnlockedIds));
			});
			success(
				"Changes applied",
				`${pendingIds.size} cosmetic${pendingIds.size === 1 ? "" : "s"} updated.`
			);
		} catch (error) {
			console.error(error);
			const message =
				error instanceof Error ? error.message : "Failed to apply cosmetic changes.";
			toastError("Changes not applied", message);
		} finally {
			setIsSaving(false);
		}
	}, [
		draftUnlockedIds,
		execute,
		isSaving,
		pendingIds,
		startTransition,
		success,
		toastError,
	]);

	const categoryAnalytics = useMemo(() => {
		return Object.entries(categories)
			.map(([categoryName, items]) => {
				const total = items.length;
				const unlocked = items.filter((item) => draftUnlockedIds.has(item.id)).length;
				const missing = total - unlocked;
				const percentage = total > 0 ? Math.round((unlocked / total) * 100) : 0;

				return { categoryName, total, unlocked, missing, percentage };
			})
			.sort((a, b) => {
				if (b.percentage !== a.percentage) return b.percentage - a.percentage;
				return b.unlocked - a.unlocked;
			});
	}, [draftUnlockedIds]);

	const categoryPercentageByName = useMemo(() => {
		const map = new Map<string, number>();
		for (const row of categoryAnalytics) {
			map.set(row.categoryName, row.percentage);
		}
		return map;
	}, [categoryAnalytics]);

	const totalUnlocked = draftUnlockedIds.size;
	const totalMissing = totalCosmetics - totalUnlocked;
	const overallCompletion = totalCosmetics
		? Math.round((totalUnlocked / totalCosmetics) * 100)
		: 0;
	const completedCategories = categoryAnalytics.filter((c) => c.missing === 0).length;

	const normalizedSearchQuery = filterSearchQuery.trim().toLowerCase();

	const renderableCategories = useMemo<RenderableCategory[]>(() => {
		return Object.entries(categories)
			.map(([categoryName, items]) => {
				if (activeFilter !== "All" && activeFilter !== categoryName) return null;

				const filteredItems = items.filter((item) => {
					const matchesType =
						activeTypeFilter === "All" || item.type === activeTypeFilter;
					const matchesSearch =
						normalizedSearchQuery.length === 0 ||
						item.name.toLowerCase().includes(normalizedSearchQuery);
					const itemUnlocked = draftUnlockedIds.has(item.id);
					const matchesVisibility =
						visibilityFilter === "all" ||
						(visibilityFilter === "unlocked" ? itemUnlocked : !itemUnlocked);

					return matchesType && matchesSearch && matchesVisibility;
				});

				if (filteredItems.length === 0) return null;

				const categoryUnlockedCount = filteredItems.filter((item) =>
					draftUnlockedIds.has(item.id)
				).length;

				return { categoryName, filteredItems, categoryUnlockedCount };
			})
			.filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
	}, [
		activeFilter,
		activeTypeFilter,
		normalizedSearchQuery,
		draftUnlockedIds,
		visibilityFilter,
	]);

	const visibleItemCount = useMemo(
		() =>
			renderableCategories.reduce((total, cat) => total + cat.filteredItems.length, 0),
		[renderableCategories]
	);

	const hasActiveFilters =
		activeFilter !== "All" ||
		activeTypeFilter !== "All" ||
		visibilityFilter !== "all" ||
		filterSearchQuery.trim().length > 0;

	const resetFilters = useCallback(() => {
		setFilterSearchQuery("");
		setActiveFilter("All");
		setActiveTypeFilter("All");
		setVisibilityFilter("all");
		setFilterResetKey((key) => key + 1);
	}, []);

	const handleSearchQueryChange = useCallback((query: string) => {
		setFilterSearchQuery(query);
	}, []);

	const openMobileSidebar = useCallback(() => {
		startTransition(() => {
			setSidebarOpen(true);
		});
	}, []);

	const closeMobileSidebar = useCallback(() => {
		setSidebarOpen(false);
	}, []);

	const sidebarProps = {
		filterSearchQuery,
		resetKey: filterResetKey,
		overallCompletion,
		totalUnlocked,
		totalCosmetics,
		totalMissing,
		completedCategories,
		categoryAnalytics,
		activeFilter,
		activeTypeFilter,
		visibilityFilter,
		hasActiveFilters,
		onSearchQueryChange: handleSearchQueryChange,
		onActiveFilterChange: setActiveFilter,
		onActiveTypeFilterChange: setActiveTypeFilter,
		onVisibilityFilterChange: setVisibilityFilter,
		onResetFilters: resetFilters,
	};

	const layoutMinHeight = { minHeight: "calc(100vh - 180px)" } satisfies CSSProperties;

	return (
		<div
			className={`w-full flex flex-col ${pendingIds.size > 0 ? "pb-24" : ""}`}
			style={layoutMinHeight}
		>
			<div className="lg:hidden mb-4 flex items-center justify-between gap-3">
				<button
					type="button"
					onClick={openMobileSidebar}
					className="inline-flex items-center gap-2 rounded-xl border border-neutral-700/80 bg-neutral-900/70 px-4 py-2.5 text-xs uppercase tracking-[0.18em] font-bold text-neutral-300 hover:border-teal-500/50 hover:text-teal-200 transition-colors"
				>
					<FaSliders className="w-3.5 h-3.5" />
					Filters
					{hasActiveFilters && (
						<span className="ml-1 flex h-4 w-4 items-center justify-center rounded-full bg-teal-500 text-[9px] font-black text-black">
							!
						</span>
					)}
				</button>
				<p className="text-xs text-neutral-500 uppercase tracking-[0.16em] font-semibold">
					{visibleItemCount} item{visibleItemCount !== 1 ? "s" : ""}
				</p>
			</div>

			{sidebarOpen && (
				<div className="lg:hidden fixed inset-0 z-50 flex">
					<div
						className="absolute inset-0 bg-black/75"
						onClick={closeMobileSidebar}
						aria-hidden
					/>
					<aside className="relative w-72 max-w-[85vw] h-full bg-neutral-950 border-r border-neutral-800/80 flex flex-col overflow-y-auto p-5">
						<div className="flex items-center justify-between mb-5">
							<div className="flex items-center gap-2">
								<FaFilter className="w-3.5 h-3.5 text-teal-300" />
								<p className="text-xs uppercase tracking-[0.2em] font-bold text-neutral-200">
									Filters
								</p>
							</div>
							<button
								type="button"
								onClick={closeMobileSidebar}
								className="rounded-lg border border-neutral-700 bg-neutral-900 p-2 text-neutral-400 hover:text-neutral-100 transition-colors"
							>
								<FaXmark className="w-3.5 h-3.5" />
							</button>
						</div>
						<WardrobeSidebar {...sidebarProps} />
					</aside>
				</div>
			)}

			<div className="flex gap-5 lg:gap-6 flex-1">
				<aside className="hidden lg:flex flex-col w-64 xl:w-72 shrink-0 self-start">
					<div className="sticky top-6 rounded-2xl border border-neutral-800/80 bg-neutral-950/75 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.4)]">
						<div className="flex items-center gap-2 mb-5">
							<FaSliders className="w-3.5 h-3.5 text-teal-300" />
							<p className="text-[10px] uppercase tracking-[0.22em] font-bold text-neutral-300">
								Wardrobe Controls
							</p>
						</div>
						<WardrobeSidebar {...sidebarProps} />
					</div>
				</aside>

				<div className="flex-1 min-w-0 flex flex-col gap-5">
					<div className="flex items-center justify-between gap-3 flex-wrap">
						<div className="flex items-center gap-3 flex-wrap">
							<p className="text-xs text-neutral-400 uppercase tracking-[0.18em] font-semibold">
								<span className="text-neutral-100 font-black">{visibleItemCount}</span>{" "}
								item{visibleItemCount !== 1 ? "s" : ""}
							</p>

							{activeFilter !== "All" && (
								<button
									type="button"
									onClick={() => setActiveFilter("All")}
									className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/40 bg-teal-500/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-teal-200 hover:bg-teal-500/20 transition-colors"
								>
									{activeFilter}
									<FaXmark className="w-2.5 h-2.5" />
								</button>
							)}
							{activeTypeFilter !== "All" && (
								<button
									type="button"
									onClick={() => setActiveTypeFilter("All")}
									className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-200 hover:bg-cyan-500/20 transition-colors"
								>
									{activeTypeFilter}
									<FaXmark className="w-2.5 h-2.5" />
								</button>
							)}
							{visibilityFilter !== "all" && (
								<button
									type="button"
									onClick={() => setVisibilityFilter("all")}
									className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-500/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-sky-200 hover:bg-sky-500/20 transition-colors"
								>
									{visibilityFilter === "unlocked" ? "Unlocked" : "Locked"}
									<FaXmark className="w-2.5 h-2.5" />
								</button>
							)}
							{filterSearchQuery.trim().length > 0 && (
								<button
									type="button"
									onClick={() => {
										setFilterSearchQuery("");
										setFilterResetKey((key) => key + 1);
									}}
									className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/40 bg-violet-500/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-violet-200 hover:bg-violet-500/20 transition-colors"
								>
									&ldquo;{filterSearchQuery.trim().slice(0, 20)}&rdquo;
									<FaXmark className="w-2.5 h-2.5" />
								</button>
							)}
						</div>

						{hasActiveFilters && (
							<button
								type="button"
								onClick={resetFilters}
								className="text-[10px] uppercase tracking-[0.16em] font-bold text-neutral-500 hover:text-rose-300 transition-colors"
							>
								Clear all
							</button>
						)}
					</div>

					{visibleItemCount === 0 ? (
						<div className="flex-1 rounded-2xl border border-dashed border-neutral-700/60 bg-neutral-950/30 flex flex-col items-center justify-center py-24 px-6 text-center">
							<div className="w-12 h-12 rounded-2xl border border-neutral-700 bg-neutral-900/60 flex items-center justify-center mb-4">
								<FaMagnifyingGlass className="w-5 h-5 text-neutral-600" />
							</div>
							<p className="text-sm uppercase tracking-[0.18em] text-neutral-400 font-bold">
								No matches
							</p>
							<p className="text-neutral-600 mt-2 text-sm max-w-xs">
								Try adjusting your filters or search with a broader term.
							</p>
							<button
								type="button"
								onClick={resetFilters}
								className="mt-5 rounded-xl border border-neutral-700 bg-neutral-900/60 px-4 py-2 text-xs uppercase tracking-[0.16em] font-bold text-neutral-300 hover:border-teal-500/50 hover:text-teal-200 transition-colors"
							>
								Reset Filters
							</button>
						</div>
					) : (
						<VirtualizedCategoryList
							categories={renderableCategories}
							categoryPercentageByName={categoryPercentageByName}
							isUnlocked={isUnlocked}
							isLoading={isLoading}
							onToggle={toggleCosmetic}
							onToggleCategory={toggleCategory}
						/>
					)}
				</div>
			</div>
			{pendingIds.size > 0 && (
				<div className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-6xl -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-500/30 bg-neutral-950/95 p-3 shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur sm:px-5">
					<p className="text-xs font-semibold text-neutral-300">
						<span className="text-teal-200">{pendingIds.size}</span> unsaved change
						{pendingIds.size === 1 ? "" : "s"}
					</p>
					<div className="flex items-center gap-2">
						<button
							type="button"
							onClick={cancelChanges}
							disabled={isSaving}
							className="rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-2 text-[10px] uppercase tracking-[0.14em] font-bold text-neutral-300 hover:border-neutral-500 hover:text-neutral-100 disabled:opacity-50 transition-colors"
						>
							Cancel
						</button>
						<button
							type="button"
							onClick={applyChanges}
							disabled={isSaving}
							className="inline-flex items-center gap-2 rounded-lg border border-teal-400/40 bg-teal-500/15 px-4 py-2 text-[10px] uppercase tracking-[0.14em] font-bold text-teal-100 hover:bg-teal-500/25 disabled:opacity-50 transition-colors"
						>
							{isSaving && (
								<span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
							)}
							Apply changes
						</button>
					</div>
				</div>
			)}
		</div>
	);
}

interface VirtualizedCategoryListProps {
	categories: RenderableCategory[];
	categoryPercentageByName: Map<string, number>;
	isUnlocked: (id: number) => boolean;
	isLoading: (id: number) => boolean;
	onToggle: (id: number) => void;
	onToggleCategory: (items: CosmeticItem[], action: "unlock" | "lock") => void;
}

interface VirtualRowProps {
	category: RenderableCategory;
	offset: number;
	paddingBottom: number;
	dataIndex: number;
	measureRef: (el: Element | null) => void;
	catPercentage: number;
	categoryStart: number;
	gridColumnCount: number;
	estimatedRowSize: number;
	isUnlocked: (id: number) => boolean;
	isLoading: (id: number) => boolean;
	onToggle: (id: number) => void;
	onToggleCategory: (items: CosmeticItem[], action: "unlock" | "lock") => void;
}

const VirtualRow = memo(function VirtualRow({
	category,
	offset,
	paddingBottom,
	dataIndex,
	measureRef,
	catPercentage,
	categoryStart,
	gridColumnCount,
	estimatedRowSize,
	isUnlocked,
	isLoading,
	onToggle,
	onToggleCategory,
}: VirtualRowProps) {
	return (
		<div
			data-index={dataIndex}
			ref={measureRef}
			style={{
				position: "absolute",
				top: 0,
				left: 0,
				width: "100%",
				transform: `translateY(${offset}px)`,
				paddingBottom,
			}}
		>
			<CosmeticCategorySection
				categoryName={category.categoryName}
				filteredItems={category.filteredItems}
				categoryUnlockedCount={category.categoryUnlockedCount}
				catPercentage={catPercentage}
				categoryStart={categoryStart}
				gridColumnCount={gridColumnCount}
				estimatedRowSize={estimatedRowSize}
				isUnlocked={isUnlocked}
				isLoading={isLoading}
				onToggle={onToggle}
				onToggleCategory={onToggleCategory}
			/>
		</div>
	);
});

function VirtualizedCategoryList({
	categories,
	categoryPercentageByName,
	isUnlocked,
	isLoading,
	onToggle,
	onToggleCategory,
}: VirtualizedCategoryListProps) {
	const containerRef = useRef<HTMLDivElement | null>(null);
	const gridProbeRef = useRef<HTMLDivElement | null>(null);
	const [gridMetrics, setGridMetrics] = useState({ columns: 1, width: 0, gap: 0 });
	const [scrollMargin, setScrollMargin] = useState(0);

	useLayoutEffect(() => {
		const element = gridProbeRef.current;
		if (!element || typeof window === "undefined") return;

		const updateMetrics = () => {
			const style = window.getComputedStyle(element);
			const template = style.gridTemplateColumns;
			const repeatMatch = template.match(/repeat\((\d+),/);
			const minmaxMatches = template.match(/minmax\(/g);
			const columns =
				Number(repeatMatch?.[1]) ||
				minmaxMatches?.length ||
				template.split(" ").filter(Boolean).length ||
				1;
			const width = element.clientWidth;
			const gap = Number.parseFloat(style.columnGap || "0") || 0;

			setGridMetrics((prev) => {
				if (prev.columns === columns && prev.width === width && prev.gap === gap) {
					return prev;
				}
				return { columns, width, gap };
			});
		};

		updateMetrics();
		if (typeof ResizeObserver === "undefined") {
			window.addEventListener("resize", updateMetrics);
			return () => window.removeEventListener("resize", updateMetrics);
		}
		const observer = new ResizeObserver(updateMetrics);
		observer.observe(element);
		return () => observer.disconnect();
	}, []);

	useLayoutEffect(() => {
		const element = containerRef.current;
		if (!element || typeof window === "undefined") return;

		const updateMargin = () => {
			const rect = element.getBoundingClientRect();
			const next = rect.top + window.scrollY;
			setScrollMargin((prev) => (prev === next ? prev : next));
		};

		updateMargin();
		if (typeof ResizeObserver === "undefined") {
			window.addEventListener("resize", updateMargin);
			return () => window.removeEventListener("resize", updateMargin);
		}

		const observer = new ResizeObserver(updateMargin);
		observer.observe(element);
		window.addEventListener("resize", updateMargin);
		return () => {
			observer.disconnect();
			window.removeEventListener("resize", updateMargin);
		};
	}, [categories]);

	const columnCount = Math.max(1, gridMetrics.columns || 1);
	const estimateRowSize = useMemo(() => {
		if (!gridMetrics.width || columnCount <= 0) return 260;
		const totalGap = gridMetrics.gap * (columnCount - 1);
		const cardWidth = (gridMetrics.width - totalGap) / columnCount;
		return Math.max(200, Math.round(cardWidth + 70 + gridMetrics.gap));
	}, [gridMetrics, columnCount]);

	const sectionGap = 24;
	const baseSectionHeight = 150;

	const rowVirtualizer = useWindowVirtualizer({
		count: categories.length,
		estimateSize: (index) => {
			const items = categories[index]?.filteredItems.length ?? 0;
			const rows = Math.ceil(items / columnCount);
			const gap = index === categories.length - 1 ? 0 : sectionGap;
			return baseSectionHeight + rows * estimateRowSize + gap;
		},
		overscan: 5,
		scrollMargin,
	});

	const virtualRows = rowVirtualizer.getVirtualItems();
	const totalSize = rowVirtualizer.getTotalSize();
	return (
		<div ref={containerRef} className="relative contain-paint will-change-transform">
			<div
				ref={gridProbeRef}
				className={cosmeticCardGridClassName}
				style={{
					position: "absolute",
					inset: 0,
					height: 0,
					overflow: "hidden",
					visibility: "hidden",
					pointerEvents: "none",
				}}
			/>
			<div style={{ height: totalSize, position: "relative" }}>
				{virtualRows.map((virtualRow) => {
					const category = categories[virtualRow.index];
					if (!category) return null;
					const offset = virtualRow.start - rowVirtualizer.options.scrollMargin;
					const gap = virtualRow.index === categories.length - 1 ? 0 : sectionGap;

					return (
						<VirtualRow
							key={virtualRow.key}
							category={category}
							offset={offset}
							paddingBottom={gap}
							dataIndex={virtualRow.index}
							measureRef={rowVirtualizer.measureElement}
							catPercentage={categoryPercentageByName.get(category.categoryName) ?? 0}
							categoryStart={virtualRow.start}
							gridColumnCount={columnCount}
							estimatedRowSize={estimateRowSize}
							isUnlocked={isUnlocked}
							isLoading={isLoading}
							onToggle={onToggle}
							onToggleCategory={onToggleCategory}
						/>
					);
				})}
			</div>
		</div>
	);
}
