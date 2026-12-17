"use client";

import { useEffect, useState } from "react";
import { IoMdArrowDropup } from "react-icons/io";

export default function GoBackUp() {
	const [currentScrollY, setCurrentScrollY] = useState<number>(0);

	useEffect(() => {
		const handleScroll = () => {
			console.log("Scroll position:", window.scrollY);
			setCurrentScrollY(window.scrollY);
		};

		window.addEventListener("scroll", handleScroll);
	}, []);

	if (currentScrollY < 1000) {
		return null;
	}

	return (
		<button
			className="flex h-11 w-11 items-center justify-center rounded-full bg-black/80 backdrop-blur-md border border-neutral-700 text-neutral-300 hover:text-white hover:border-neutral-400 transition-all duration-300 shadow-[0_0_20px_rgba(0,0,0,0.5)] cursor-pointer"
			aria-label="Go back to top"
			onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
		>
			<IoMdArrowDropup className="h-6 w-6" />
		</button>
	);
}
