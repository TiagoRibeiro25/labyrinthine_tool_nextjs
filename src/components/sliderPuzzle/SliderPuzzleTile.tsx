interface SliderPuzzleTileProps {
	tile: number;
	index: number;
	isAnimating: boolean;
	isPlaying: boolean;
	isSolved: boolean;
	onClick: (index: number) => void;
}

export function SliderPuzzleTile({
	tile,
	index,
	isAnimating,
	isPlaying,
	isSolved,
	onClick,
}: SliderPuzzleTileProps) {
	return (
		<div
			onClick={() => onClick(index)}
			className={`relative flex aspect-square w-full select-none items-center justify-center rounded-xl text-2xl font-bold transition-all duration-300 ease-out sm:text-3xl ${
				isAnimating ? "animate-tile-slide-in" : ""
			} ${
				tile === 0
					? "cursor-default border border-dashed border-neutral-800 bg-transparent hover:border-neutral-700"
					: isPlaying && !isSolved
						? "cursor-pointer border border-neutral-600 bg-linear-to-br from-neutral-700 to-neutral-800 text-neutral-100 hover:border-neutral-400 hover:from-neutral-600 hover:to-neutral-700 hover:shadow-[0_8px_24px_rgba(255,255,255,0.12)] active:scale-95"
						: "border border-emerald-900/60 bg-neutral-800/80 text-neutral-500"
			} ${!isPlaying && tile !== 0 && !isSolved ? "opacity-40 grayscale" : ""}`}
		>
			{tile !== 0 && (
				<span className="drop-shadow-[0_3px_4px_rgba(0,0,0,0.9)]">{tile}</span>
			)}
		</div>
	);
}
