"use client";

import { useState } from "react";

const StarInput = ({
  name,
  label,
  required = false,
}: {
  name: string;
  label: string;
  required?: boolean;
}) => {
  const [value, setValue] = useState(0);
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <fieldset className="flex flex-wrap items-center gap-3">
      <legend className="sr-only">{label}</legend>
      <span aria-hidden className="w-32 text-sm font-semibold text-[var(--label-ink)]">
        {label}
      </span>
      <div className="flex" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <label
            key={star}
            onMouseEnter={() => setHover(star)}
            className={`cursor-pointer px-0.5 text-2xl leading-none transition ${
              star <= shown ? "text-[var(--brand-orange)]" : "text-[var(--line)]"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={star}
              required={required}
              checked={value === star}
              onChange={() => setValue(star)}
              className="sr-only"
            />
            ★<span className="sr-only">{star} of 5</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
};

export default StarInput;
