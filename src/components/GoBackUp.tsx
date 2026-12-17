"use client";

import { useEffect, useState } from "react";
import { IoMdArrowDropup } from "react-icons/io";

export default function GoBackUp() {
	const [currentScrollY, setCurrentScrollY] = useState<number>(0);

	useEffect(() => {
		const handleScroll = () => {
			setCurrentScrollY(window.scrollY);
		};

		handleScroll();
		window.addEventListener("scroll", handleScroll, { passive: true });

		return () => {
			window.removeEventListener("scroll", handleScroll);
		};
	}, []);

	if (currentScrollY < 1000) {
		return null;
	}

	return (
		<button
			className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-neutral-700 bg-black/80 text-neutral-300 shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-neutral-400 hover:text-white"
			aria-label="Go back to top"
			onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
		>
			<IoMdArrowDropup className="h-6 w-6" />
		</button>
	);
}
