"use client";

import { FaArrowRightFromBracket } from "react-icons/fa6";
import { useDisclosure } from "../hooks/useDisclosure";
import LogoutConfirmModal from "./LogoutConfirmModal";

export default function LogoutButton() {
	const { isOpen, open, close } = useDisclosure();

	return (
		<>
			<button
				type="button"
				onClick={open}
				className="group inline-flex w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-neutral-700 bg-black/35 px-6 py-3 text-sm font-bold uppercase tracking-[0.14em] text-neutral-300 transition-all duration-300 hover:border-red-500/50 hover:bg-red-950/30 hover:text-red-200 sm:w-auto"
			>
				<FaArrowRightFromBracket className="h-4 w-4 transition-transform group-hover:translate-x-1" />
				Logout
			</button>

			<LogoutConfirmModal isOpen={isOpen} onClose={close} />
		</>
	);
}
