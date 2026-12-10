const PlatformLayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <main className="flex-1">{children}</main>
    </div>
  );
};

export default PlatformLayout;
