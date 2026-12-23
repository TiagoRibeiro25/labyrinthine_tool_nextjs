export async function register() {
	if (process.env.NEXT_RUNTIME !== "nodejs") {
		return;
	}

	try {
		const { pruneInvalidUserCosmetics } = await import(
			"./lib/cosmetics-maintenance"
		);
		await pruneInvalidUserCosmetics();
	} catch (error) {
		// Do not prevent the server from starting if the database is temporarily
		// unavailable; admin cleanup can retry reconciliation later.
		console.error("Failed to reconcile cosmetics catalogue unlocks:", error);
	}
}
