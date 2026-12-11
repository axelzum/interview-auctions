import type { Bid, Listing } from "../types";

export interface PaginatedListings {
	data: Listing[];
	metadata: {
		page: number;
		size: number;
		totalPages: number;
	};
	links: {
		self: string;
		next: string | null;
		prev: string | null;
		first: string;
		last: string;
	};
}

export async function getListings(
	page: number,
	size: number,
): Promise<PaginatedListings> {
	const params = new URLSearchParams({
		page: String(page),
		size: String(size),
	});
	const res = await fetch(`/api/listings?${params}`);
	if (!res.ok) throw new Error("Failed to fetch listings");
	return res.json();
}

export async function getAllListings(): Promise<Listing[]> {
	const firstPage = await getListings(1, 100);
	const remainingPages = await Promise.all(
		Array.from(
			{ length: Math.max(0, firstPage.metadata.totalPages - 1) },
			(_, index) => getListings(index + 2, firstPage.metadata.size),
		),
	);

	return [firstPage, ...remainingPages].flatMap((response) => response.data);
}

export async function getListing(id: string): Promise<Listing> {
	const res = await fetch(`/api/listings/${id}`);
	if (!res.ok) throw new Error("Failed to fetch listing");
	return res.json();
}

export async function createListing(data: { title: string }): Promise<Listing> {
	const res = await fetch("/api/listings", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(data),
	});
	if (!res.ok) {
		const body = await res.json().catch(() => ({}));
		throw new Error(body.error || body.detail || "Failed to create listing");
	}
	return res.json();
}

export async function placeBid(
	listingId: string,
	bidder: string,
	amount: number,
): Promise<Listing> {
	const res = await fetch(`/api/listings/${listingId}/bids`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ bidder, amount }),
	});
	if (!res.ok) {
		const data = await res.json().catch(() => ({}));
		throw new Error(data.error || data.detail || "Failed to place bid");
	}
	return res.json();
}

export async function getBids(listingId: string): Promise<Bid[]> {
	const res = await fetch(`/api/listings/${listingId}/bids`);
	if (!res.ok) throw new Error("Failed to fetch bids");
	return res.json();
}

type BidListener = (listingId: string, bid: Bid) => void;

const bidListeners = new Set<BidListener>();
let bidEventSource: EventSource | null = null;

export function subscribeToBids(onBid: BidListener): () => void {
	bidListeners.add(onBid);

	if (!bidEventSource) {
		bidEventSource = new EventSource("/api/bids/events");
		bidEventSource.addEventListener("bid", (event: MessageEvent) => {
			if (event.data) {
				const { listingId, bid } = JSON.parse(event.data) as {
					listingId: string;
					bid: Bid;
				};
				bidListeners.forEach((listener) => listener(listingId, bid));
			}
		});
	}

	return () => {
		bidListeners.delete(onBid);
		if (bidListeners.size === 0) {
			bidEventSource?.close();
			bidEventSource = null;
		}
	};
}
