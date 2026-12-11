import type { PaginatedListings } from "../api/listings";
import type { Listing } from "../types";
import ListingCard from "./ListingCard";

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
}: Props) {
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
					<div className="listing-grid">
						{listings.map((listing) => (
							<ListingCard
								key={listing.id}
								listing={listing}
								isSelected={listing.id === selectedId}
								onClick={() => onSelect(listing)}
							/>
						))}
					</div>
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
