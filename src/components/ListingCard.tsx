import type { Listing } from "../types";
import { formatCountdown } from "../utils/countdown";

interface Props {
	listing: Listing;
	currentTime: number;
	isSelected: boolean;
	onClick: () => void;
}

export default function ListingCard({
	listing,
	currentTime,
	isSelected,
	onClick,
}: Props) {
	const closed = listing.status === "closed";
	const {countdown, color: countdownColor} = formatCountdown(listing.endsAt, currentTime);

	return (
		<div
			className={`listing-card ${isSelected ? "listing-card--selected" : ""} ${closed ? "listing-card--closed" : ""}`}
			onClick={onClick}
			role="button"
			tabIndex={0}
			onKeyDown={(e) => e.key === "Enter" && onClick()}
		>
			{/* TODO: Image doesn't work on created listings, falls back to alt */}
			<img
				src={listing.imageUrl}
				alt={listing.title}
				className="listing-card__image"
			/>
			<div className="listing-card__body">
				<span className={`badge badge--${listing.category}`}>
					{listing.category}
				</span>
				<h3 className="listing-card__title">{listing.title}</h3>
				<div className="listing-card__bid">
					Current bid: <strong>${listing.currentBid.toLocaleString()}</strong>
				</div>
				<div
					className={`listing-card__time ${closed ? "listing-card__time--ended countdown--ended" : `countdown--${countdownColor}`}`}
				>
					{listing.status === "closed"
						? "Ended"
						: countdown}
				</div>
			</div>
		</div>
	);
}
