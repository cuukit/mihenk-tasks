interface StarsProps {
  /** 0–5, may have one decimal. */
  rating: number;
}

/** Filled and empty stars for a rating, read out as "Rated 4.5 out of 5". */
export function Stars({ rating }: StarsProps) {
  const full = Math.round(rating);
  return (
    <span className="stars" role="img" aria-label={`Rated ${rating} out of 5`}>
      {'★'.repeat(full)}
      {'☆'.repeat(5 - full)}
    </span>
  );
}
