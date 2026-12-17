"use client";

import { usePathname } from "next/navigation";
import { type FC, type PropsWithChildren } from "react";

const Background: FC<PropsWithChildren> = ({ children }) => {
	const pathname = usePathname();

	let backgroundClass;
	switch (pathname) {
		case "/":
		case "/about":
			backgroundClass = "bg-[url('/images/Chapter_1_Entrance.webp')]";
			break;
		case "/login":
		case "/signup":
			backgroundClass = "bg-[url('/images/candle.webp')]";
			break;
		case "/dashboard":
		case "/cosmetics":
		case pathname.match(/^\/profile\/[^\/]+\/missing$/)?.input: // Matches /profile/:username/missing
		case pathname.match(/^\/profile\/[^\/]+\/owned$/)?.input: // Matches /profile/:username/owned
		case pathname.match(/^\/compare\/[^\/]+$/)?.input: // Matches /compare/:username
			backgroundClass = "bg-[url('/images/chap1.jpg')]";
			break;
		case "/search":
		case pathname.match(/^\/profile\/[^\/]+$/)?.input: // Matches /profile/:username
		case "/friends":
		case pathname.match(/^\/profile\/[^\/]+\/friends$/)?.input: // Matches /profile/:username/friends
		case "/missing-cosmetics":
		case "/leaderboard":
		case "/activity":
		case "/notifications":
			backgroundClass = "bg-[url('/images/house.jpg')]";
			break;
		case "/admin":
		case "/puzzles":
		case pathname.match(/^\/puzzles\/.+$/)?.input: // Matches /puzzles/:puzzleId
			backgroundClass = "bg-[url('/images/puzzles.jpg')]";
			break;
		default:
			backgroundClass = "bg-[url('/images/do_not_enter.png')]";
			break;
	}

	return (
		<div
			className={`min-h-screen w-full overflow-auto bg-black/60 bg-cover bg-center bg-no-repeat bg-fixed bg-blend-overlay ${backgroundClass}`}
		>
			{children}
		</div>
	);
};

export default Background;
