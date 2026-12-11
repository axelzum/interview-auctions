import { useEffect, useState } from "react";
import { getListings, type PaginatedListings } from "./api/listings";
import CreateListingForm from "./components/CreateListingForm";
import ListingDetail from "./components/ListingDetail";
import ListingsPanel from "./components/ListingsPanel";
import type { Listing } from "./types";

export default function App() {
	// TODO: SOOO much prop drilling. Add React Context.
	const [listings, setListings] = useState<Listing[]>([]);
	const [page, setPage] = useState(1);
	const [pageSize, setPageSize] = useState(2);
	const [pagination, setPagination] = useState<PaginatedListings | null>(null);
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [showCreateForm, setShowCreateForm] = useState(false);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		setLoading(true);
		setError(null);
		getListings(page, pageSize)
			.then((response) => {
				setListings(response.data);
				setPagination(response);
			})
			.catch((err) =>
				setError(
					err instanceof Error ? err.message : "Failed to load listings",
				)
			)
			.finally(() => setLoading(false));
	}, [page, pageSize]);

	const selectedListing = listings.find((l) => l.id === selectedId) ?? null;

	const handleBidSuccess = (updated: Listing) => {
		setListings((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
	};

	const handleListingCreated = async (listing: Listing) => {
		setSelectedId(listing.id);
		setShowCreateForm(false);
		try {
			const latestPage = await getListings(
				pagination?.metadata.totalPages ?? 1,
				pageSize,
			);
			setListings(latestPage.data);
			setPagination(latestPage);
			setPage(latestPage.metadata.totalPages);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to load listings");
		}
	};

	return (
		<div className="app">
			<header className="app-header">
				<h1>Interview Auctions</h1>
				<p className="app-header__subtitle">Farm Equipment Marketplace</p>
			</header>
			<div className="app-body">
				<ListingsPanel
					listings={listings}
					selectedId={selectedId}
					page={page}
					pageSize={pageSize}
					pagination={pagination}
					loading={loading}
					error={error}
					onSelect={(listing) => {
						setSelectedId(listing.id);
						setShowCreateForm(false);
					}}
					onCreate={() => {
						setShowCreateForm(true);
						setSelectedId(null);
					}}
					onPageChange={setPage}
					onPageSizeChange={(size) => {
						setPageSize(size);
						setPage(1);
					}}
				/>
				<main className="panel panel--right">
					{showCreateForm ? (
						<CreateListingForm onSuccess={handleListingCreated} />
					) : selectedListing ? (
						<ListingDetail
							listing={selectedListing}
							onBidSuccess={handleBidSuccess}
						/>
					) : (
						<div className="empty-state">
							<p>Select a listing to view details and place a bid.</p>
						</div>
					)}
				</main>
			</div>
		</div>
	);
}
