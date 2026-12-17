interface LightsOutCellProps {
	isLit: boolean;
	isAnimating: boolean;
	isWon: boolean;
	onClick: () => void;
}

export function LightsOutCell({
	isLit,
	isAnimating,
	isWon,
	onClick,
}: LightsOutCellProps) {
	return (
		<button
			onClick={onClick}
			disabled={isWon}
			className={`h-full w-full transform rounded-xl border-2 shadow-inner transition-all duration-300 active:scale-95 ${
				isAnimating ? "animate-cell-toggle" : ""
			} ${
				isLit
					? "border-amber-100 bg-amber-300 shadow-[0_0_15px_rgba(252,211,77,0.6)] hover:bg-amber-200 hover:shadow-[0_0_25px_rgba(252,211,77,0.8)]"
					: "border-neutral-800 bg-neutral-900 hover:border-neutral-700 hover:bg-neutral-800"
			} ${isWon ? "cursor-default" : "cursor-pointer"}`}
			aria-label={`Toggle cell ${isLit ? "on" : "off"}`}
		/>
	);
}
