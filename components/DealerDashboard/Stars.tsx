const Stars = ({ value }: { value: number | null | undefined }) => {
  if (!value) return <span className="text-[var(--text-muted)]">—</span>;

  const rounded = Math.round(value);

  return (
    <span title={`${value} of 5`} className="whitespace-nowrap">
      <span className="text-[var(--brand-orange)]">
        {"★".repeat(rounded)}
        <span className="text-[var(--value-box-border)]">{"★".repeat(5 - rounded)}</span>
      </span>{" "}
      <span className="text-xs text-[var(--label-ink)]">
        {Number.isInteger(value) ? value : value.toFixed(1)}/5
      </span>
    </span>
  );
};

export default Stars;
