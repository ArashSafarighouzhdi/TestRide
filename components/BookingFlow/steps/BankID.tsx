"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import type { BookingRequestInput, BookingStepProps } from "@/types/booking";
import { finalizeBooking } from "@/lib/booking/finalizeBooking";

type FlowStage = "idle" | "sign" | "verified";

type TransactionResponse = {
  verificationId?: string;
  autoStartToken?: string;
  error?: string;
};

type BankIDProps = BookingStepProps & {
  bookingRequest: BookingRequestInput;
};

const BankID = ({ onContinue, bookingRequest }: BankIDProps) => {
  const router = useRouter();

  const [stage, setStage] = useState<FlowStage>("idle");
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [autoStartToken, setAutoStartToken] = useState<string | null>(null);
  const [qrData, setQrData] = useState("");
  const [error, setError] = useState("");
  const [hint, setHint] = useState("");
  const [starting, setStarting] = useState(true);

  const [bookingError, setBookingError] = useState("");
  const [canRetryBooking, setCanRetryBooking] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const collectLock = useRef(false);
  const startAttempted = useRef(false);
  const onContinueRef = useRef(onContinue);
  const bookingRequestRef = useRef(bookingRequest);

  useEffect(() => {
    onContinueRef.current = onContinue;
  }, [onContinue]);

  const startSign = useCallback(async () => {
    try {
      setError("");
      setHint("");
      setQrData("");
      setStarting(true);

      const response = await fetch("/api/bankid/sign", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bookingRequest: bookingRequestRef.current,
        }),
      });

      const data: TransactionResponse = await response.json();

      if (response.status === 401) {
        setError("Please log in with BankID before continuing.");
        router.push("/customer/login");
        return;
      }

      if (!response.ok || !data.autoStartToken || !data.verificationId) {
        throw new Error(data.error || "Could not start BankID signing.");
      }

      setVerificationId(data.verificationId);
      setAutoStartToken(data.autoStartToken);
      setStage("sign");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not start BankID signing.",
      );
    } finally {
      setStarting(false);
    }
  }, [router]);

  useEffect(() => {
    if (startAttempted.current) return;

    startAttempted.current = true;
    void startSign();
  }, [startSign]);

  useEffect(() => {
    if (stage !== "sign" || !verificationId) return;

    let active = true;

    const refreshQR = async () => {
      try {
        const response = await fetch(`/api/bankid/qr/${verificationId}`, {
          cache: "no-store",
        });

        const data = await response.json();

        if (active && response.ok && data.qrCode) {
          setQrData(data.qrCode);
        }
      } catch {
      }
    };

    void refreshQR();

    const interval = setInterval(refreshQR, 1000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [stage, verificationId]);

  useEffect(() => {
    if (stage !== "sign" || !verificationId) return;

    let active = true;

    const checkStatus = async () => {
      if (collectLock.current) return;

      collectLock.current = true;

      try {
        const response = await fetch("/api/bankid/collect", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ verificationId }),
          cache: "no-store",
        });

        const data = await response.json();

        if (!active) return;

        if (!response.ok) {
          throw new Error(data.error || "Could not check BankID status.");
        }

        if (data.status === "pending") {
          setHint(data.hintCode || "Waiting for BankID confirmation...");
        }

        if (data.status === "verified") {
          setStage("verified");
          setQrData("");

          if (data.booking) {
            setHint("BankID signing completed successfully.");

            onContinueRef.current({
              summary: `Booking ${data.booking.bookingReference} saved.`,
            });
          } else {
            setHint("");
            setBookingError(
              data.bookingError ||
                "Your signature was saved, but the booking could not be saved.",
            );
            setCanRetryBooking(data.retryable !== false);
          }
        }

        if (data.status === "failed") {
          setStage("idle");
          setQrData("");
          setError(
            data.hintCode
              ? `BankID failed: ${data.hintCode}`
              : "BankID signing failed.",
          );
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not check BankID status.",
          );
        }
      } finally {
        collectLock.current = false;
      }
    };

    void checkStatus();

    const interval = setInterval(checkStatus, 2000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [stage, verificationId]);

  const retryBooking = async () => {
    if (!verificationId) return;

    setRetrying(true);

    try {
      const booking = await finalizeBooking(verificationId);

      setBookingError("");
      onContinueRef.current({
        summary: `Booking ${booking.bookingReference} saved.`,
      });
    } catch (err) {
      setBookingError(
        err instanceof Error ? err.message : "The booking could not be saved.",
      );
    } finally {
      setRetrying(false);
    }
  };

  const openBankIDUrl = autoStartToken
    ? `https://app.bankid.com/?autostarttoken=${encodeURIComponent(
        autoStartToken,
      )}`
    : null;

  return (
    <div>
      <h3 className="font-bold text-[#1D3557]">BankID Digital Signing</h3>

      <p className="mt-2 text-sm leading-6 text-[#68738D]">
        Your identity has already been verified. Use BankID to digitally sign
        your consent for this motorcycle test ride booking.
      </p>

      <div className="mt-5 rounded-xl border border-[#D9DEEA] bg-[#F8F9FC] p-5">
        <p className="font-semibold text-[#1D3557]">Swedish BankID</p>

        {starting && (
          <p className="mt-4 text-sm text-[#68738D]">
            Starting BankID signing...
          </p>
        )}

        {stage === "sign" && (
          <div className="mt-5 flex flex-col items-center">
            <p className="text-center text-sm font-medium text-[#1D3557]">
              Scan the QR code to sign your consent
            </p>

            <div className="mt-4 flex min-h-[220px] w-full items-center justify-center rounded-xl bg-white p-4">
              {qrData ? (
                <QRCodeSVG value={qrData} size={200} level="L" marginSize={2} />
              ) : (
                <p className="text-sm text-[#68738D]">Generating QR code...</p>
              )}
            </div>

            {openBankIDUrl && (
              <a
                href={openBankIDUrl}
                className="mt-4 text-sm font-semibold text-[#5265FF] underline"
              >
                Open BankID on this device
              </a>
            )}

            <p className="mt-3 text-center text-xs text-[#68738D]">
              Keep this page open while signing.
            </p>
          </div>
        )}

        {stage === "verified" && !bookingError && (
          <p className="mt-4 text-sm font-medium text-green-700">
            Your booking consent has been signed successfully.
          </p>
        )}

        {bookingError && (
          <div className="mt-4">
            <p className="text-sm text-red-600" role="alert">
              {bookingError}
            </p>

            {canRetryBooking && (
              <button
                type="button"
                onClick={retryBooking}
                disabled={retrying}
                className="mt-3 rounded-lg bg-[#1D3557] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {retrying ? "Saving..." : "Try Again"}
              </button>
            )}
          </div>
        )}

        {hint && (
          <p className="mt-3 text-center text-sm text-[#68738D]">{hint}</p>
        )}

        {error && (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
      </div>

      {error && stage === "idle" && (
        <button
          type="button"
          onClick={() => {
            startAttempted.current = true;
            void startSign();
          }}
          disabled={starting}
          className="mt-5 w-full rounded-xl bg-[#1D3557] px-6 py-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          Try Again
        </button>
      )}
    </div>
  );
};

export default BankID;
