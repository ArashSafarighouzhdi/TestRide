"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { RemoveDealerPhoto, SaveDealerPhoto } from "@/actions/dealer-photo-actions";
import {
  DEALER_PHOTOS_BUCKET,
  MAX_SHOWROOM_PHOTOS,
  type DealerPhotoKind,
} from "@/lib/dealer/photos";
import { createClient } from "@/lib/supabase/browserClient";
import { primaryButtonClass, secondaryButtonClass } from "./fields";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

type Photo = { id: string; url: string };

const toWebp = async (file: File, kind: DealerPhotoKind) => {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d")!;

  if (kind === "logo") {
    const side = Math.min(bitmap.width, bitmap.height);
    canvas.width = 400;
    canvas.height = 400;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, 400, 400);
    context.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      400,
      400,
    );
  } else {
    const scale = Math.min(1, 1600 / bitmap.width);
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  }
  bitmap.close();

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not read the picture."))),
      "image/webp",
      0.82,
    ),
  );
};

const DealerPhotosEditor = ({
  dealerId,
  dealerName,
  logo,
  photos,
}: {
  dealerId: string;
  dealerName: string;
  logo: Photo | null;
  photos: Photo[];
}) => {
  const router = useRouter();
  const logoInput = useRef<HTMLInputElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const roomLeft = MAX_SHOWROOM_PHOTOS - photos.length;

  const upload = async (files: File[], kind: DealerPhotoKind) => {
    setError("");

    const chosen = kind === "logo" ? files.slice(0, 1) : files.slice(0, roomLeft);
    if (chosen.some((file) => !TYPES.includes(file.type))) {
      setError("Choose JPG, PNG or WebP pictures.");
      return;
    }
    if (chosen.some((file) => file.size > MAX_FILE_SIZE)) {
      setError("A picture can be at most 10 MB.");
      return;
    }

    setBusy(kind);

    try {
      for (const file of chosen) {
        const blob = await toWebp(file, kind);
        const path = `${dealerId}/${crypto.randomUUID()}.webp`;

        const { error: uploadError } = await createClient()
          .storage.from(DEALER_PHOTOS_BUCKET)
          .upload(path, blob, { contentType: "image/webp", cacheControl: "31536000" });

        if (uploadError) throw new Error("The photo could not be uploaded. Please try again.");

        const result = await SaveDealerPhoto(path, kind);
        if (result?.error) throw new Error(result.error);
      }

      if (kind === "showroom" && files.length > chosen.length) {
        setError(`Only ${MAX_SHOWROOM_PHOTOS} showroom photos are allowed, so some were not added.`);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The photo could not be uploaded.");
    } finally {
      setBusy(null);
    }
  };

  const remove = async (photoId: string) => {
    setBusy(photoId);
    setError("");
    const result = await RemoveDealerPhoto(photoId);
    if (result?.error) setError(result.error);
    else router.refresh();
    setBusy(null);
  };

  const initials = dealerName
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6 px-5 py-5">
      <div className="flex flex-wrap items-center gap-5">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo.url}
            alt={`${dealerName} logo`}
            className="h-24 w-24 rounded-2xl bg-white object-cover ring-1 ring-[var(--border)]"
          />
        ) : (
          <span className="flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--brand-orange)] to-amber-400 text-2xl font-extrabold text-white">
            {initials}
          </span>
        )}
        <div className="space-y-2">
          <p className="text-sm font-bold text-[var(--heading-ink)]">Profile picture or logo</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => logoInput.current?.click()}
              disabled={busy !== null}
              className={primaryButtonClass}
            >
              {busy === "logo" ? "Saving..." : logo ? "Change" : "Upload"}
            </button>
            {logo && (
              <button
                type="button"
                onClick={() => remove(logo.id)}
                disabled={busy !== null}
                className={secondaryButtonClass}
              >
                Remove
              </button>
            )}
          </div>
          <p className="text-xs text-[var(--label-ink)]">
            Shown to customers next to your name. A square picture works best.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <p className="text-sm font-bold text-[var(--heading-ink)]">
            Showroom photos ({photos.length} of {MAX_SHOWROOM_PHOTOS})
          </p>
          <p className="text-xs text-[var(--label-ink)]">
            Customers see them when they choose a dealer.
          </p>
        </div>

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {photos.map((photo) => (
            <li key={photo.id} className="relative overflow-hidden rounded-2xl ring-1 ring-[var(--border)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt="Showroom" className="aspect-[4/3] w-full object-cover" />
              <button
                type="button"
                onClick={() => remove(photo.id)}
                disabled={busy !== null}
                className="absolute right-2 top-2 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-red-600 shadow-sm ring-1 ring-red-200 disabled:opacity-60"
              >
                {busy === photo.id ? "..." : "Remove"}
              </button>
            </li>
          ))}

          {roomLeft > 0 && (
            <li>
              <button
                type="button"
                onClick={() => photoInput.current?.click()}
                disabled={busy !== null}
                className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-[var(--border)] text-sm font-bold text-[var(--accent-blue)] transition hover:border-[var(--accent-blue)] disabled:opacity-60"
              >
                <span className="text-2xl leading-none">+</span>
                {busy === "showroom" ? "Uploading..." : "Add photos"}
              </button>
            </li>
          )}
        </ul>
      </div>

      <p className="text-xs text-[var(--label-ink)]">JPG, PNG or WebP, at most 10 MB each.</p>
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}

      <input
        ref={logoInput}
        type="file"
        accept={TYPES.join(",")}
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          if (files.length) void upload(files, "logo");
          event.target.value = "";
        }}
      />
      <input
        ref={photoInput}
        type="file"
        accept={TYPES.join(",")}
        multiple
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          if (files.length) void upload(files, "showroom");
          event.target.value = "";
        }}
      />
    </div>
  );
};

export default DealerPhotosEditor;
