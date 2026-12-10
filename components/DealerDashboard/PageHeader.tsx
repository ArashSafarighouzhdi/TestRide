const PageHeader = ({
  eyebrow,
  title,
  description,
  back,
  actions,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  back?: React.ReactNode;
  actions?: React.ReactNode;
}) => {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && <div className="mb-3">{back}</div>}
        {eyebrow && <p className="dt-eyebrow">{eyebrow}</p>}
        <h1 className="mt-1 text-[var(--heading-ink)]">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-[var(--label-ink)]">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
};

export default PageHeader;
