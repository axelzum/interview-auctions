import { useEffect, useState } from "react";
import { getBids, subscribeToBids } from "../api/listings";
import type { Bid } from "../types";

interface Props {
	listingId: string;
}

function mergeBids(...lists: Bid[][]): Bid[] {
	const bidsById = new Map<string, Bid>();
	for (const bid of lists.flat()) {
		bidsById.set(bid.id, bid);
	}
	return [...bidsById.values()].sort(
		(a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp),
	);
}

export default function BidHistory({ listingId }: Props) {
	const [bids, setBids] = useState<Bid[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let active = true;
		setLoading(true);
		setError(null);
		setBids([]);

		const unsubscribe = subscribeToBids((eventListingId, bid) => {
			if (active && eventListingId === listingId) {
				setBids((current) => mergeBids([bid], current));
			}
		});

		getBids(listingId)
			.then((data) => {
				if (active) {
					setBids((current) => mergeBids(data, current));
				}
			})
			.catch((err) => {
				if (active) {
					setError(err instanceof Error ? err.message : "Failed to load bids");
				}
			})
			.finally(() => {
				if (active) {
					setLoading(false);
				}
			});

		return () => {
			active = false;
			unsubscribe();
		};
	}, [listingId]);

	return (
		<section className="bid-history" aria-labelledby="bid-history-title">
			<h3 className="bid-history__title" id="bid-history-title">
				Bid History
			</h3>
			{loading && <div className="state-message">Loading bids…</div>}
			{error && (
				<div className="state-message state-message--error">{error}</div>
			)}
			{!loading && !error && bids.length === 0 && (
				<div className="state-message">No bids yet.</div>
			)}
			{!loading && !error && bids.length > 0 && (
				<div className="bid-history__table-wrapper">
					<table className="bid-history__table">
						<thead>
							<tr>
								<th scope="col">Bidder</th>
								<th scope="col">Amount</th>
								<th scope="col">Date</th>
							</tr>
						</thead>
						<tbody>
							{bids.map((bid) => (
								<tr key={bid.id}>
									<td>{bid.bidder}</td>
									<td>${bid.amount.toLocaleString()}</td>
									<td>
										<time dateTime={bid.timestamp}>
											{new Date(bid.timestamp).toLocaleString()}
										</time>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</section>
	);
}
