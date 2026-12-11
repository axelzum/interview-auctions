export type CountdownTone = "blue" | "yellow" | "red" | "ended";

export function formatCountdown(
	endsAt: string,
	now: number,
): { countdown: string; color?: CountdownTone } {
	const remaining = Date.parse(endsAt) - now;
	if (remaining <= 0) return { countdown: "Ended" };

	const totalSeconds = Math.floor(remaining / 1000);
	const days = Math.floor(totalSeconds / 86400);
	const hours = Math.floor((totalSeconds % 86400) / 3600);
	const minutes = Math.floor((totalSeconds % 3600) / 60);
	const seconds = totalSeconds % 60;

	if (days > 0) {
		return { countdown: `${days}d ${hours}h`, color: "blue" };
	}
	if (hours > 0) {
		return { countdown: `${hours}h ${minutes}m`, color: "yellow" };
	}

	return { countdown: `${minutes}m ${seconds}s`, color: "red" };
}
