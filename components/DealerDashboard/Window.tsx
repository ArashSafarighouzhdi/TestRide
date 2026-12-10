const Window = ({
  title,
  description,
  actions,
  children,
  className = "",
}: {
  className?: string;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) => {
  return (
    <section className={`dt-card overflow-hidden ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] px-5 pb-3 pt-4">
        <div className="min-w-0">
          <h2 className="text-base text-[var(--heading-ink)]">{title}</h2>
          {description && (
            <p className="mt-0.5 text-sm text-[var(--label-ink)]">{description}</p>
          )}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
};

export default Window;
