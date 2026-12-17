"use client";

import { FaPenToSquare } from "react-icons/fa6";
import { useDisclosure } from "../../hooks/useDisclosure";
import EditProfileModal from "./EditProfileModal";
import type { EditProfileInitialData } from "./EditProfileData";

interface EditProfileButtonProps {
	initialData: EditProfileInitialData;
}

export default function EditProfileButton({ initialData }: EditProfileButtonProps) {
	const { isOpen, open, close } = useDisclosure();

	return (
		<>
			<button
				onClick={open}
				className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-neutral-700 bg-black/35 px-6 py-3 text-sm font-bold uppercase tracking-[0.14em] text-neutral-200 transition-all duration-300 hover:-translate-y-0.5 hover:border-neutral-500 hover:bg-neutral-900 hover:text-white"
			>
				<FaPenToSquare className="h-3.5 w-3.5" />
				Edit Profile
			</button>

			{isOpen && (
				<EditProfileModal isOpen={isOpen} onClose={close} initialData={initialData} />
			)}
		</>
	);
}
