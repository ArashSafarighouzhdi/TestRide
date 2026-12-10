"use client";

import { useMemo, useState } from "react";
import MotorcycleCard from "@/components/MotorcycleCard";
import type { Motorcycle } from "@/types/motorcycle";

type MotorcycleListProps = {
  motorcycles: Motorcycle[];
};

const MotorcycleList = ({ motorcycles }: MotorcycleListProps) => {
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("All");
  const [category, setCategory] = useState("All");
  const [licence, setLicence] = useState("All");

  const activeMotorcycles = useMemo(
    () => motorcycles.filter((motorcycle) => motorcycle.isActive),
    [motorcycles],
  );

  const brands = useMemo(
    () =>
      Array.from(
        new Set(activeMotorcycles.map((motorcycle) => motorcycle.brand)),
      ).sort(),
    [activeMotorcycles],
  );

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          activeMotorcycles
            .map((motorcycle) => motorcycle.category)
            .filter(Boolean),
        ),
      ).sort(),
    [activeMotorcycles],
  );

  const filteredMotorcycles = useMemo(() => {
    return activeMotorcycles.filter((motorcycle) => {
      const searchMatch =
        `${motorcycle.brand} ${motorcycle.model} ${motorcycle.displayName}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const brandMatch = brand === "All" || motorcycle.brand === brand;
      const categoryMatch =
        category === "All" || motorcycle.category === category;

      const licenceMatch =
        licence === "All" ||
        motorcycle.licenceRequirements.availableCategories.includes(
          licence as "A1" | "A2" | "A",
        );

      return searchMatch && brandMatch && categoryMatch && licenceMatch;
    });
  }, [activeMotorcycles, search, brand, category, licence]);

  const resetFilters = () => {
    setSearch("");
    setBrand("All");
    setCategory("All");
    setLicence("All");
  };

  return (
    <section className="w-full">
      <div className="mb-6">
        <div className="relative">
          <svg
            className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--text-muted)]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search bikes..."
            aria-label="Search motorcycles"
            className="h-12 w-full rounded-full border border-[var(--border)] bg-white pl-14 pr-5 text-sm text-[var(--heading-ink)] outline-none transition placeholder:text-[var(--text-muted)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[245px_minmax(0,1fr)]">
        <aside className="dt-card p-5 lg:sticky lg:top-[calc(var(--header-height)+1.5rem)]">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-base text-[var(--heading-ink)]">Filters</h2>
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[var(--accent-blue)] shadow-sm ring-1 ring-[var(--border)] transition hover:ring-[var(--accent-blue)]"
            >
              Clear all
            </button>
          </div>

          <div className="border-t border-[var(--border)] py-5">
            <h3 className="dt-eyebrow mb-3">
              Brand
            </h3>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setBrand("All")}
                className={`rounded-full border px-3 py-2 text-xs font-bold transition ${
                  brand === "All"
                    ? "border-[var(--ink)] bg-[var(--ink)] text-white shadow-sm"
                    : "border-[var(--border)] bg-white text-[var(--text-secondary)] hover:border-[var(--accent-blue)] hover:text-[var(--accent-blue)]"
                }`}
              >
                All brands
              </button>

              {brands.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setBrand(item)}
                  className={`rounded-full border px-3 py-2 text-xs font-bold transition ${
                    brand === item
                      ? "border-[var(--ink)] bg-[var(--ink)] text-white shadow-sm"
                      : "border-[var(--border)] bg-white text-[var(--text-secondary)] hover:border-[var(--accent-blue)] hover:text-[var(--accent-blue)]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[var(--border)] py-5">
            <h3 className="dt-eyebrow mb-3">
              Category
            </h3>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCategory("All")}
                className={`rounded-full border px-3 py-2 text-xs font-bold transition ${
                  category === "All"
                    ? "border-[var(--ink)] bg-[var(--ink)] text-white shadow-sm"
                    : "border-[var(--border)] bg-white text-[var(--text-secondary)] hover:border-[var(--accent-blue)] hover:text-[var(--accent-blue)]"
                }`}
              >
                All
              </button>

              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={`rounded-full border px-3 py-2 text-xs font-bold transition ${
                    category === item
                      ? "border-[var(--ink)] bg-[var(--ink)] text-white shadow-sm"
                      : "border-[var(--border)] bg-white text-[var(--text-secondary)] hover:border-[var(--accent-blue)] hover:text-[var(--accent-blue)]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[var(--border)] py-5">
            <h3 className="dt-eyebrow mb-3">
              Licence
            </h3>

            <div className="grid grid-cols-3 gap-2">
              {["All", "A1", "A2", "A"].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setLicence(item)}
                  className={`rounded-full border px-3 py-2 text-sm font-bold transition ${
                    licence === item
                      ? "border-[var(--accent-blue)] bg-[hsl(226_84%_52%/0.08)] text-[var(--accent-blue)]"
                      : "border-[var(--border)] bg-white text-[var(--text-secondary)] hover:border-[var(--accent-blue)] hover:text-[var(--accent-blue)]"
                  }`}
                >
                  {item === "All" ? "All" : item}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl text-[var(--heading-ink)]">
                Motorcycles
              </h2>
              <p className="mt-1 text-sm text-[var(--label-ink)]">
                {filteredMotorcycles.length} bikes found
              </p>
            </div>
          </div>

          {filteredMotorcycles.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {filteredMotorcycles.map((motorcycle) => (
                <MotorcycleCard key={motorcycle.id} motorcycle={motorcycle} />
              ))}
            </div>
          ) : (
            <div className="dt-card px-6 py-16 text-center">
              <h3 className="text-lg text-[var(--heading-ink)]">
                No motorcycles found
              </h3>
              <p className="mt-2 text-sm text-[var(--label-ink)]">
                Try changing your search or filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-full bg-[var(--brand-orange)] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-orange-hover)]"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default MotorcycleList;
