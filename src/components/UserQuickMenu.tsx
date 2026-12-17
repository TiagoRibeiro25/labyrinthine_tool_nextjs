"use client";

import Image from "next/image";
import { useRef } from "react";
import { FaArrowRightFromBracket, FaShirt, FaUser, FaUserGroup } from "react-icons/fa6";
import { useDisclosure } from "../hooks/useDisclosure";
import { useOnClickOutside } from "../hooks/useOnClickOutside";
import LogoutConfirmModal from "./LogoutConfirmModal";
import Link from "next/link";

interface UserQuickMenuProps {
	username: string;
	avatarUrl: string;
}

const MENU_ITEMS = [
	{
		id: "profile",
		label: "Profile",
		getHref: (username: string) => `/profile/${encodeURIComponent(username)}`,
		icon: FaUser,
	},
	{
		id: "friends",
		label: "Friends",
		getHref: () => "/friends",
		icon: FaUserGroup,
	},
	{
		id: "wardrobe",
		label: "Wardrobe",
		getHref: () => "/cosmetics",
		icon: FaShirt,
	},
] as const;

export default function UserQuickMenu({ username, avatarUrl }: UserQuickMenuProps) {
	const menuRef = useRef<HTMLDivElement>(null);
	const { isOpen, toggle, close } = useDisclosure();
	const { isOpen: isLogoutOpen, open: openLogout, close: closeLogout } = useDisclosure();

	useOnClickOutside(menuRef, close);

	return (
		<>
			<div ref={menuRef} className="relative">
				<button
					type="button"
					onClick={toggle}
					className="relative h-11 w-11 cursor-pointer overflow-hidden rounded-full border border-neutral-700 bg-black/80 shadow-[0_8px_24px_rgba(0,0,0,0.45)] ring-1 ring-white/5 transition-all duration-300 hover:border-neutral-400 hover:ring-white/15"
					aria-label="Open account menu"
					aria-expanded={isOpen}
					aria-haspopup="menu"
				>
					<Image
						src={avatarUrl}
						alt={username}
						fill
						className="object-cover"
						sizes="44px"
					/>
				</button>

				{isOpen ? (
					<div
						role="menu"
						aria-label="Account menu"
						className="absolute bottom-full right-0 mb-3 w-56 overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950/95 shadow-[0_24px_60px_rgba(0,0,0,0.7)] backdrop-blur-xl"
					>
						<div className="border-b border-neutral-800/80 px-4 py-3">
							<p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-500">
								Signed in as
							</p>
							<p className="mt-0.5 truncate text-sm font-bold text-neutral-100">
								{username}
							</p>
						</div>

						<div className="p-1.5">
							{MENU_ITEMS.map((item) => {
								const Icon = item.icon;
								const href = item.getHref(username);

								return (
									<Link
										key={item.id}
										href={href}
										onClick={() => {
											close();
										}}
										prefetch={true}
										role="menuitem"
										className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-neutral-300 transition-colors hover:bg-white/5 hover:text-neutral-100"
									>
										<Icon className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
										{item.label}
									</Link>
								);
							})}
						</div>

						<div className="border-t border-neutral-800/80 p-1.5">
							<button
								type="button"
								role="menuitem"
								onClick={() => {
									close();
									openLogout();
								}}
								className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-300/90 transition-colors hover:bg-red-950/40 hover:text-red-200"
							>
								<FaArrowRightFromBracket className="h-3.5 w-3.5 shrink-0" />
								Logout
							</button>
						</div>
					</div>
				) : null}
			</div>

			<LogoutConfirmModal isOpen={isLogoutOpen} onClose={closeLogout} />
		</>
	);
}
