"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { RemoveAvatar, SaveAvatar } from "@/actions/customer-avatar-action";
import { AVATAR_BUCKET } from "@/lib/customer/avatar";
import { createClient } from "@/lib/supabase/browserClient";
import CustomerAvatar from "@/components/CustomerAvatar";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const SIZE = 256;

const toSquareWebp = async (file: File) => {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  canvas
    .getContext("2d")!
    .drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      SIZE,
      SIZE,
    );
  bitmap.close();

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not read the picture."))),
      "image/webp",
      0.85,
    ),
  );
};

const buttonClass =
  "rounded-full px-4 py-2 text-center text-xs font-bold transition disabled:opacity-60";

const AvatarEditor = ({
  userId,
  url,
  initials,
  name,
}: {
  userId: string;
  url: string | null;
  initials: string;
  name: string;
}) => {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const upload = async (file: File) => {
    setError("");

    if (!TYPES.includes(file.type)) {
      setError("Choose a JPG, PNG or WebP picture.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("The picture can be at most 5 MB.");
      return;
    }

    setBusy(true);

    try {
      const blob = await toSquareWebp(file);
      const path = `${userId}/${crypto.randomUUID()}.webp`;

      const { error: uploadError } = await createClient()
        .storage.from(AVATAR_BUCKET)
        .upload(path, blob, { contentType: "image/webp", cacheControl: "31536000" });

      if (uploadError) throw new Error("The photo could not be uploaded. Please try again.");

      const result = await SaveAvatar(path);
      if (result?.error) throw new Error(result.error);

      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The photo could not be uploaded.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError("");

    const result = await RemoveAvatar();
    if (result?.error) setError(result.error);
    else router.refresh();

    setBusy(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-5">
      <CustomerAvatar url={url} initials={initials} name={name} size="lg" />

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy}
            className={`${buttonClass} bg-[var(--brand-orange)] text-white`}
          >
            {busy ? "Saving..." : url ? "Change photo" : "Upload photo"}
          </button>
          {url && (
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className={`${buttonClass} bg-white text-[var(--heading-ink)] ring-1 ring-[var(--border)]`}
            >
              Remove photo
            </button>
          )}
        </div>
        <p className="text-xs text-[var(--label-ink)]">
          JPG, PNG or WebP, at most 5 MB. Without a photo we show your initials.
        </p>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>

      <input
        ref={input}
        type="file"
        accept={TYPES.join(",")}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
          event.target.value = "";
        }}
      />
    </div>
  );
};

export default AvatarEditor;
