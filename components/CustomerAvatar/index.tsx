const CustomerAvatar = ({
  url,
  initials,
  name,
  size = "sm",
}: {
  url: string | null;
  initials: string;
  name: string;
  size?: "sm" | "lg";
}) => {
  const box = size === "lg" ? "h-24 w-24 text-3xl" : "h-10 w-10 text-sm";

  if (url) {
    return (
      <img
        src={url}
        alt={name}
        className={`${box} shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm`}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={`${box} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-rose-500 font-extrabold tracking-wide text-white ring-2 ring-white shadow-sm`}
    >
      {initials}
    </span>
  );
};

export default CustomerAvatar;
