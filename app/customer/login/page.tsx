"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";

const STORAGE_KEY = "testride_bankid_auth_verification_id";

type LoginStage = "idle" | "starting" | "waiting" | "success";

type AuthResponse = {
  verificationId?: string;
  autoStartToken?: string;
  error?: string;
};

const CustomerLoginPage = () => {
  const router = useRouter();

  const [stage, setStage] = useState<LoginStage>("idle");
  const [verificationId, setVerificationId] = useState("");
  const [autoStartToken, setAutoStartToken] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [error, setError] = useState("");
  const [hint, setHint] = useState("");

  const collectLock = useRef(false);

  const startLogin = async () => {
    try {
      setError("");
      setHint("");
      setQrCode("");
      setStage("starting");

      const response = await fetch("/api/bankid/auth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data: AuthResponse = await response.json();

      if (!response.ok || !data.verificationId || !data.autoStartToken) {
        throw new Error(data.error || "Could not start BankID login.");
      }

      setVerificationId(data.verificationId);
      setAutoStartToken(data.autoStartToken);
      setStage("waiting");
    } catch (err) {
      setStage("idle");
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    }
  };

  const checkLoginStatus = useCallback(async () => {
    if (!verificationId || collectLock.current) return;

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

      if (!response.ok) {
        throw new Error(data.error || "Could not check BankID status.");
      }

      if (data.status === "pending") {
        setHint(data.hintCode || "Waiting for BankID confirmation...");
        return;
      }

      if (data.status === "complete") {
        localStorage.setItem(STORAGE_KEY, verificationId);
        setStage("success");
        setHint("Your identity has been verified.");

        window.setTimeout(() => {
          router.replace("/motorcycles");
          router.refresh();
        }, 900);
      }

      if (data.status === "failed") {
        setStage("idle");
        setVerificationId("");
        setAutoStartToken("");
        setQrCode("");
        setError(
          data.hintCode
            ? `BankID login failed: ${data.hintCode}`
            : "BankID login failed. Please try again.",
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not check BankID status.",
      );
    } finally {
      collectLock.current = false;
    }
  }, [verificationId, router]);

  useEffect(() => {
    if (stage !== "waiting" || !verificationId) return;

    let active = true;

    const refreshQR = async () => {
      try {
        const response = await fetch(`/api/bankid/qr/${verificationId}`, {
          cache: "no-store",
        });

        const data = await response.json();

        if (active && response.ok && data.qrCode) {
          setQrCode(data.qrCode);
        }
      } catch {
      }
    };

    refreshQR();

    const qrInterval = window.setInterval(refreshQR, 1000);

    const collectInterval = window.setInterval(() => {
      if (active) void checkLoginStatus();
    }, 2000);

    return () => {
      active = false;
      window.clearInterval(qrInterval);
      window.clearInterval(collectInterval);
    };
  }, [stage, verificationId, checkLoginStatus]);

  const bankIdUrl = autoStartToken
    ? `https://app.bankid.com/?autostarttoken=${encodeURIComponent(
        autoStartToken,
      )}`
    : "";

  return (
    <div className="flex flex-1 flex-col bg-[#F4F6F9]">
      <main className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6 lg:py-8 [@media(min-width:1024px)_and_(max-height:820px)]:py-4 short:py-1">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[#E1E6EC] bg-white shadow-[0_20px_60px_rgba(15,23,41,0.10)] lg:grid-cols-[0.9fr_1.1fr]">
          <section className="relative flex flex-col justify-between overflow-hidden bg-[#0F1729] p-8 text-white sm:p-10 [@media(min-width:1024px)_and_(max-height:820px)]:p-8 short:py-6!">
            <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border-[40px] border-white/[0.04]" />
            <div className="absolute -bottom-28 -left-20 h-72 w-72 rounded-full border-[40px] border-[#FF6B2C]/10" />

            <div className="relative">
              <p className="text-xs font-bold tracking-[0.22em] text-[#FF8A58]">
                TESTRIDE CUSTOMER AREA
              </p>

              <h1 className="mt-7 text-3xl font-extrabold leading-tight sm:text-4xl short:mt-4">
                Your next ride
                <span className="mt-1 block text-[#FF6B2C]">starts here.</span>
              </h1>

              <p className="mt-5 max-w-sm text-sm leading-7 text-white/75">
                Log in securely to explore motorcycles, manage your bookings
                and get ready for your next test ride.
              </p>
            </div>

            <div className="relative mt-8 [@media(min-width:1024px)_and_(max-height:820px)]:mt-6 border-t border-white/15 pt-6 short:mt-4! short:pt-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="h-5 w-5 text-[#FF8A58]"
                    aria-hidden="true"
                  >
                    <path
                      d="M5 16.5h14l-1.4-5.6a2 2 0 0 0-1.94-1.52H8.34A2 2 0 0 0 6.4 10.9L5 16.5Z"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx="7.5"
                      cy="17.5"
                      r="1.5"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    />
                    <circle
                      cx="16.5"
                      cy="17.5"
                      r="1.5"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    />
                    <path
                      d="M9 9.4 10.2 7h3.6L15 9.4"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                <div>
                  <p className="text-sm font-semibold">Discover. Book. Ride.</p>
                  <p className="mt-1 text-xs text-white/55">
                    Your motorcycle test ride journey.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="flex flex-col justify-center p-7 sm:p-10 [@media(min-width:1024px)_and_(max-height:820px)]:px-10 [@media(min-width:1024px)_and_(max-height:820px)]:py-7 short:py-3!">
            <div className="mx-auto w-full max-w-md">
              <div className="mb-8 short:mb-3">
                <p className="text-sm font-bold uppercase tracking-wider text-[#FF6B2C]">
                  CUSTOMER LOGIN
                </p>

                <h2 className="mt-2 text-3xl font-bold text-[#0F1729] short:mt-1">
                  Welcome
                </h2>

                <p className="mt-3 text-sm short:mt-1.5 leading-6 text-[#64748B]">
                  Use your Swedish BankID to securely access your TESTRIDE
                  account.
                </p>
              </div>

              <div className="rounded-2xl border border-[#DCE5E9] bg-[#F7FAFB] p-5 sm:p-6 short:p-4!">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-[#183E4F]">
                      Secure identification
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Powered by Swedish BankID
                    </p>
                  </div>

                  <img
                    src="/bankid-logo.svg"
                    alt="BankID"
                    className="h-16 w-auto object-contain"
                  />
                </div>

                {stage === "idle" && (
                  <>
                    <p className="mt-6 text-sm leading-6 text-[#475569] short:mt-3">
                      Identify yourself with BankID. No password or separate
                      customer account registration is needed.
                    </p>

                    <button
                      type="button"
                      onClick={startLogin}
                      className="mt-6 short:mt-4 flex h-[62px] w-full items-center justify-center gap-4 rounded-[22px] bg-[#203F50] px-6 text-white shadow-[0_12px_22px_rgba(24,62,79,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#183747] hover:shadow-[0_15px_26px_rgba(24,62,79,0.28)] active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <img
                        src="/bankid-logo-white.svg"
                        alt="BankID"
                        className="h-12 w-auto shrink-0 object-contain"
                      />
                      <span className="text-[15px] font-extrabold tracking-[-0.2px]">
                        Continue with BankID
                      </span>
                    </button>
                  </>
                )}

                {stage === "starting" && (
                  <div className="py-10 text-center">
                    <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#D7E2E7] border-t-[#183E4F]" />
                    <p className="mt-4 text-sm font-medium text-[#183E4F]">
                      Starting secure BankID login...
                    </p>
                  </div>
                )}

                {stage === "waiting" && (
                  <div className="mt-6 text-center">
                    <p className="text-sm font-semibold text-[#183E4F]">
                      Scan the QR code with your BankID app
                    </p>

                    <div className="mx-auto mt-5 flex min-h-[230px] w-full max-w-[260px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white p-4">
                      {qrCode ? (
                        <QRCodeSVG
                          value={qrCode}
                          size={210}
                          level="L"
                          marginSize={2}
                        />
                      ) : (
                        <div className="text-sm text-[#64748B]">
                          Preparing QR code...
                        </div>
                      )}
                    </div>

                    <a
                      href={bankIdUrl}
                      className="mt-5 inline-flex items-center justify-center text-center rounded-lg border border-[#183E4F] px-5 py-3 text-sm font-semibold text-[#183E4F] transition hover:bg-[#EAF1F4]"
                    >
                      Open BankID on this device
                    </a>

                    <p className="mt-4 text-xs leading-5 text-[#64748B]">
                      Keep this page open while you complete the identification.
                    </p>

                    {hint && (
                      <p className="mt-3 text-sm text-[#183E4F]">{hint}</p>
                    )}
                  </div>
                )}

                {stage === "success" && (
                  <div className="py-10 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E7F5EC] text-2xl text-[#168348]">
                      ✓
                    </div>
                    <p className="mt-4 font-bold text-[#183E4F]">
                      Identity verified
                    </p>
                    <p className="mt-2 text-sm text-[#64748B]">
                      Redirecting you to TESTRIDE...
                    </p>
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {error}
                  </div>
                )}
              </div>

              <div className="mt-7 flex flex-col items-center gap-3 text-center short:mt-3 short:gap-1.5">
                <p className="text-xs leading-5 text-[#64748B]">
                  Your identity is verified securely through Swedish BankID.
                  TESTRIDE does not store your BankID password.
                </p>

                <Link
                  href="/"
                  className="text-sm font-semibold text-[#183E4F] transition hover:text-[#FF6B2C]"
                >
                  Back to TESTRIDE
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

export default CustomerLoginPage;
