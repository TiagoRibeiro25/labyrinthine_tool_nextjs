import { SliderPuzzleTile } from "./SliderPuzzleTile";

interface SliderPuzzleGridProps {
	tiles: number[];
	animatingTiles: Set<number>;
	isPlaying: boolean;
	isSolved: boolean;
	onTileClick: (index: number) => void;
}

export function SliderPuzzleGrid({
	tiles,
	animatingTiles,
	isPlaying,
	isSolved,
	onTileClick,
}: SliderPuzzleGridProps) {
	return (
		<div className="grid w-full max-w-xs grid-cols-3 gap-2 rounded-2xl border border-neutral-800 bg-neutral-950/70 p-2.5 shadow-[inset_0_2px_8px_rgba(0,0,0,0.35)] backdrop-blur-sm sm:max-w-sm sm:gap-2.5 sm:p-3">
			{tiles.map((tile, index) => (
				<SliderPuzzleTile
					key={index}
					tile={tile}
					index={index}
					isAnimating={animatingTiles.has(index)}
					isPlaying={isPlaying}
					isSolved={isSolved}
					onClick={onTileClick}
				/>
			))}
		</div>
	);
}
