import { useState } from "react";
import type { PaginatedListings } from "../api/listings";
import type { Listing } from "../types";
import ListingCard from "./ListingCard";

type ListingStatusFilter = "all" | Listing["status"];
type ListingSort =
	| "currentBid-asc"
	| "currentBid-desc"
	| "endsAt-asc"
	| "endsAt-desc";

interface Props {
	listings: Listing[];
	selectedId: string | null;
	page: number;
	pageSize: number;
	pagination: PaginatedListings | null;
	loading: boolean;
	error: string | null;
	onSelect: (listing: Listing) => void;
	onCreate: () => void;
	onPageChange: (page: number) => void;
	onPageSizeChange: (size: number) => void;
	currentTime: number;
}

export default function ListingsPanel({
	listings,
	selectedId,
	page,
	pageSize,
	pagination,
	loading,
	error,
	onSelect,
	onCreate,
	onPageChange,
	onPageSizeChange,
	currentTime
}: Props) {
	const [searchQuery, setSearchQuery] = useState("");
	const [statusFilter, setStatusFilter] = useState<ListingStatusFilter>("all");
	const [sortBy, setSortBy] = useState<ListingSort>("endsAt-asc");

	// TODO: This sorting only applies to currently shown page. Need to query all listings and cache them in order to sort across all pages.
	const normalizedQuery = searchQuery.trim().toLowerCase();
	const visibleListings = listings
		.filter((listing) => {
			const matchesTitle = listing.title
				.toLowerCase()
				.includes(normalizedQuery);
			const matchesStatus =
				statusFilter === "all" || listing.status === statusFilter;
			return matchesTitle && matchesStatus;
		})
		.sort((a, b) => {
			switch (sortBy) {
				case "currentBid-asc":
					return a.currentBid - b.currentBid;
				case "currentBid-desc":
					return b.currentBid - a.currentBid;
				case "endsAt-asc":
					return Date.parse(a.endsAt) - Date.parse(b.endsAt);
				case "endsAt-desc":
					return Date.parse(b.endsAt) - Date.parse(a.endsAt);
				default:
					return 0;
			}
		});

	return (
		<aside className="panel panel--left">
			<div className="panel__heading-row">
				<h2 className="panel__heading">Listings</h2>
				<button
					type="button"
					className="panel__heading-action"
					onClick={onCreate}
				>
					+ New
				</button>
			</div>
			{loading && <div className="state-message">Loading listings…</div>}
			{error && (
				<div className="state-message state-message--error">{error}</div>
			)}
			{!loading && !error && (
				<>
					<div className="listing-controls">
						<label className="listing-controls__filter">
							{"Search"}
							<input
								type="search"
								placeholder="Listing title"
								value={searchQuery}
								onChange={(event) => setSearchQuery(event.currentTarget.value)}
							/>
						</label>
						<label className="listing-controls__filter">
							{"Status"}
							<select
								value={statusFilter}
								onChange={(event) => {
									const { value } = event.currentTarget;
									setStatusFilter(value as ListingStatusFilter);
								}}
							>
								<option value="all">{'All statuses'}</option>
								<option value="active">{'Active'}</option>
								<option value="closed">{'Closed'}</option>
								<option value="pending">{'Pending'}</option>
							</select>
						</label>
						<label className="listing-controls__filter">
							{"Sort by"}
							<select
								value={sortBy}
								onChange={(event) => {
									const { value } = event.currentTarget;
									setSortBy(value as ListingSort);
								}}
							>
								<option value="endsAt-asc">{'Ending soonest'}</option>
								<option value="endsAt-desc">{'Ending latest'}</option>
								<option value="currentBid-asc">{'Current bid: low to high'}</option>
								<option value="currentBid-desc">
									{"Current bid: high to low"}
								</option>
							</select>
						</label>
						<label className="listing-controls__size">
							{"Results per page"}
							<select
								value={pageSize}
								onChange={(event) =>
									onPageSizeChange(Number(event.currentTarget.value))
								}
							>
								<option value={2}>2</option>
								<option value={4}>4</option>
								<option value={6}>6</option>
								<option value={8}>8</option>
							</select>
						</label>
					</div>
					{visibleListings.length > 0 ? (
						<div className="listing-grid">
							{visibleListings.map((listing) => (
								<ListingCard
									key={listing.id}
									listing={listing}
									isSelected={listing.id === selectedId}
									onClick={() => onSelect(listing)}
									currentTime={currentTime}
								/>
							))}
						</div>
					) : (
						<div className="state-message">
							{normalizedQuery || statusFilter !== "all"
								? "No listings match your filters."
								: "No listings available."}
						</div>
					)}
					<nav className="listing-pagination" aria-label="Listings pages">
						<button
							type="button"
							onClick={() => onPageChange(1)}
							disabled={!pagination || page === 1}
						>
							{"First"}
						</button>
						<div>
							<button
								type="button"
								onClick={() => onPageChange(page - 1)}
								disabled={!pagination?.links.prev}
							>
								{"Previous"}
							</button>
							<span aria-live="polite" className="listing-pagination__label">
								{`Page ${pagination?.metadata.page ?? page} of ${pagination?.metadata.totalPages ?? 1}`}
							</span>
							<button
								type="button"
								onClick={() => onPageChange(page + 1)}
								disabled={!pagination?.links.next}
							>
								{"Next"}
							</button>
						</div>
						<button
							type="button"
							onClick={() =>
								onPageChange(pagination?.metadata.totalPages ?? page)
							}
							disabled={!pagination || page === pagination.metadata.totalPages}
						>
							{"Last"}
						</button>
					</nav>
				</>
			)}
		</aside>
	);
}
