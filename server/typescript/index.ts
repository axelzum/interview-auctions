import cors from "cors";
import { randomUUID } from "crypto";
import express, { type Request, type Response } from "express";
import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const PORT = 3001;
const __dirname = dirname(fileURLToPath(import.meta.url));

// ============================================================
// Types
// ============================================================

type Category = "tractor" | "combine" | "implement" | "attachment";
type Status = "active" | "closed" | "pending";

interface Listing {
	id: string;
	title: string;
	description: string;
	category: Category;
	startingPrice: number;
	currentBidId: string | null;
	currentBid: number;
	currentBidder: string | null;
	status: Status;
	endsAt: string;
	imageUrl: string;
}

interface Bid {
	id: string;
	bidder: string;
	amount: number;
	timestamp: Date;
}

interface PaginatedListingsResponse {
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

interface BidRequest {
	bidder: string;
	amount: number;
}

interface CreateListingRequest {
	title: string;
}

// ============================================================
// In-memory store — seeded from data/listings.json
// ============================================================

const listings: Listing[] = JSON.parse(
	readFileSync(join(__dirname, "data", "listings.json"), "utf-8"),
);

const bidsByListing: Record<string, Bid[]> = {};
const bidSubscribers = new Set<Response>();

function closeExpiredListings(currentTime = Date.now()): void {
	for (const listing of listings) {
		if (
			listing.status !== "closed" &&
			Date.parse(listing.endsAt) <= currentTime
		) {
			listing.status = "closed";
		}
	}
}

// ============================================================
// App
// ============================================================

const app = express();

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

// GET /api/listings
app.get(
	"/api/listings",
	(
		req: Request<
			{},
			PaginatedListingsResponse,
			{},
			{ page?: string; size?: string }
		>,
		res: Response<PaginatedListingsResponse | { error: string }>,
	) => {
		closeExpiredListings();
		const page = Number(req.query.page) || 1;
		const size = Number(req.query.size) || 10;

		if (page < 0 || size <= 0) {
			return res
				.status(400)
				.json({ error: "Page and size must be positive integers" });
		}

		const totalPages = Math.ceil(listings.length / size);
		const pageUrl = (pageNumber: number) => {
			const url = new URL(
				req.originalUrl,
				`${req.protocol}://${req.get("host")}`,
			);
			url.searchParams.set("page", String(pageNumber));
			url.searchParams.set("size", String(size));
			return url.toString();
		};

		return res.json({
			data: listings.slice((page - 1) * size, page * size),
			metadata: {
				page,
				size,
				totalPages,
			},
			links: {
				self: pageUrl(page),
				next: page < totalPages ? pageUrl(page + 1) : null,
				prev: page > 1 ? pageUrl(page - 1) : null,
				first: pageUrl(1),
				last: pageUrl(totalPages),
			},
		});
	},
);

// POST /api/listings
app.post(
	"/api/listings",
	(
		req: Request<{}, Listing, CreateListingRequest>,
		res: Response<Listing | { error: string }>,
	) => {
		const { title } = req.body;

		if (!title || typeof title !== "string" || title.trim() === "") {
			return res.status(400).json({ error: "Title is required" });
		}

		const listing: Listing = {
			id: randomUUID(),
			title: title.trim(),
			description: "",
			category: "implement",
			startingPrice: 0,
			currentBidId: null,
			currentBid: 0,
			currentBidder: null,
			status: "active",
			endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
			imageUrl: "",
		};

		listings.push(listing);
		return res.status(201).json(listing);
	},
);

// GET /api/listings/:id
app.get(
	"/api/listings/:id",
	(
		req: Request<{ id: string }, Listing>,
		res: Response<Listing | { error: string }>,
	) => {
		closeExpiredListings();
		const listing = listings.find((l) => l.id === req.params.id);
		if (!listing) {
			return res.status(404).json({ error: "Listing not found" });
		}
		return res.json(listing);
	},
);

// POST /api/listings/:id/bids
app.post(
	"/api/listings/:id/bids",
	(
		req: Request<{ id: string }, Listing, BidRequest>,
		res: Response<Listing | { error: string }>,
	) => {
		closeExpiredListings();
		const listing = listings.find((l) => l.id === req.params.id);
		if (!listing) {
			return res.status(404).json({ error: "Listing not found" });
		}

		if (listing.status !== "active") {
			return res
				.status(400)
				.json({ error: "This listing is not currently active" });
		}

		const bid = req.body;

		if (
			!bid.bidder ||
			typeof bid.bidder !== "string" ||
			bid.bidder.trim() === ""
		) {
			return res.status(400).json({ error: "Bidder name is required" });
		}

		if (
			typeof bid.amount !== "number" ||
			Number.isNaN(bid.amount) ||
			bid.amount <= 0
		) {
			return res
				.status(400)
				.json({ error: "Bid amount must be a positive number" });
		}

		if (bid.amount <= listing.currentBid) {
			return res.status(400).json({
				error: `Bid must be greater than the current bid of $${listing.currentBid.toLocaleString()}`,
			});
		}

		const newBid = {
			id: randomUUID(),
			bidder: bid.bidder.trim(),
			amount: bid.amount,
			timestamp: new Date(),
		};

		listing.currentBid = newBid.amount;
		listing.currentBidder = newBid.bidder;
		listing.currentBidId = newBid.id;

		if (!bidsByListing[listing.id]) {
			bidsByListing[listing.id] = [newBid];
		} else {
			bidsByListing[listing.id].push(newBid);
		}

		const bidEvent = JSON.stringify({ listingId: listing.id, bid: newBid });
		for (const subscriber of bidSubscribers) {
			subscriber.write(`event: bid\ndata: ${bidEvent}\n\n`);
		}

		return res.status(201).json(listing);
	},
);

// GET /api/bids/events
app.get("/api/bids/events", (_req: Request, res: Response) => {
	res.set({
		"Cache-Control": "no-cache",
		Connection: "keep-alive",
		"Content-Type": "text/event-stream",
	});
	res.flushHeaders();
	res.write(": connected\n\n");

	bidSubscribers.add(res);

	res.on("close", () => {
		bidSubscribers.delete(res);
	});
});

// GET /api/listings/:id/bids
app.get(
	"/api/listings/:id/bids",
	(
		req: Request<{ id: string }, Bid[]>,
		res: Response<Bid[] | { error: string }>,
	) => {
		const listing = listings.find((l) => l.id === req.params.id);

		if (!listing) {
			return res.status(404).json({ error: "Listing not found" });
		}

		const bids = bidsByListing[req.params.id] ?? [];

		return res.json(
			bids.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()),
		);
	},
);

setInterval(closeExpiredListings, 1000);

app.listen(PORT, () => {
	console.log(`Server running at http://localhost:${PORT}`);
});
