import { LightsOutCell } from "./LightsOutCell";

interface LightsOutBoardProps {
	board: boolean[];
	animatingCells: Set<number>;
	isWon: boolean;
	onCellClick: (index: number) => void;
}

export function LightsOutBoard({
	board,
	animatingCells,
	isWon,
	onCellClick,
}: LightsOutBoardProps) {
	return (
		<div
			className={`mb-8 grid aspect-square w-full max-w-75 grid-cols-3 gap-2 rounded-2xl border-2 bg-black/30 p-2 transition-all duration-300 sm:gap-3 sm:p-3 ${
				isWon ? "animate-board-success border-transparent" : "border-neutral-800/60"
			}`}
		>
			{board.map((isLit, index) => (
				<LightsOutCell
					key={index}
					isLit={isLit}
					isAnimating={animatingCells.has(index)}
					isWon={isWon}
					onClick={() => onCellClick(index)}
				/>
			))}
		</div>
	);
}
