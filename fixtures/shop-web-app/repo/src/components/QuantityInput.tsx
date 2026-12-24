interface QuantityInputProps {
  /** Accessible name of the number field, e.g. "Quantity for Fountain Pen". */
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}

export function QuantityInput({ label, value, min = 1, max = 99, onChange }: QuantityInputProps) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return (
    <div className="quantity">
      <button
        type="button"
        className="quantity__step"
        aria-label={`Decrease ${label.toLowerCase()}`}
        disabled={value <= min}
        onClick={() => onChange(clamp(value - 1))}
      >
        −
      </button>
      <input
        type="number"
        className="quantity__input"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(event) => {
          const next = Number.parseInt(event.target.value, 10);
          if (!Number.isNaN(next)) onChange(clamp(next));
        }}
      />
      <button
        type="button"
        className="quantity__step"
        aria-label={`Increase ${label.toLowerCase()}`}
        disabled={value >= max}
        onClick={() => onChange(clamp(value + 1))}
      >
        +
      </button>
    </div>
  );
}
