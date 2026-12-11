"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import S2DateTime from "./steps/S2DateTime";
import S3DrivingLicence from "./steps/S3DrivingLicence";
import S4RidingGear from "./steps/S4RidingGear";
import S6RidingExperience from "./steps/S6RidingExperience";
import S7SpecialRequests from "./steps/S7SpecialRequests";
import S8Review from "./steps/S8Review";
import BankID from "./steps/BankID";

import type {
  BookingAnswers,
  BookingRequestInput,
  BookingSelection,
  BookingSlot,
} from "@/types/booking";
import type { Motorcycle } from "@/types/motorcycle";

type BookingFlowProps = {
  dealerMotorcycleId: string;
  slots: BookingSlot[];
  duration: number;
  motorcycle: Motorcycle;
  previousAnswers?: BookingAnswers;
  dealerName?: string;
  version?: { id: string; name: string };
};

const steps = [
  "Date & Time",
  "Driving Licence",
  "Riding Gear",
  "Riding Experience & Purchase Plans",
  "Special Requests",
  "Review & BankID Signing",
];

const BookingFlow = ({
  dealerMotorcycleId,
  slots,
  duration,
  motorcycle,
  previousAnswers,
  dealerName,
  version,
}: BookingFlowProps) => {
  const router = useRouter();

  const [activeStep, setActiveStep] = useState(0);

  const [completedSteps, setCompletedSteps] = useState<
    Record<number, BookingSelection>
  >({});

  const [showBankID, setShowBankID] = useState(false);

  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const movedByUser = useRef(false);

  useEffect(() => {
    if (!movedByUser.current) return;
    sectionRefs.current[activeStep]?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [activeStep]);
  const [signCompleted, setSignCompleted] = useState(false);

  const completeStep = (step: number, selection: BookingSelection) => {
    setCompletedSteps((previous) => ({
      ...previous,
      [step]: selection,
    }));

    movedByUser.current = true;
    setActiveStep(step + 1);
  };

  const editStep = (step: number) => {
    movedByUser.current = true;
    setActiveStep(step);
  };

  const handleReviewConfirm = () => {
    setShowBankID(true);
  };

  const bookingRequest: BookingRequestInput = {
    dealerMotorcycleId,
    availabilitySlotId: completedSteps[0]?.slotId ?? "",
    ...(version ? { variantId: version.id } : {}),
    answers: Object.values(completedSteps).reduce(
      (answers, selection) => ({ ...answers, ...selection.answers }),
      {},
    ),
  };

  const handleSignComplete = (selection: BookingSelection) => {
    setCompletedSteps((previous) => ({
      ...previous,
      5: selection,
    }));

    setSignCompleted(true);
    setShowBankID(false);

    router.push("/customer/dashboard?booked=1");
  };

  const stepComponents = [
    <S2DateTime
      key="date-time"
      slots={slots}
      duration={duration}
      onContinue={(selection) => completeStep(0, selection)}
    />,

    <S3DrivingLicence
      key="licence"
      motorcycle={motorcycle}
      initialOrigin={previousAnswers?.licenceOrigin}
      onContinue={(selection) => completeStep(1, selection)}
    />,

    <S4RidingGear
      key="gear"
      initialGear={previousAnswers?.gear}
      onContinue={(selection) => completeStep(2, selection)}
    />,

    <S6RidingExperience
      key="experience"
      initial={previousAnswers}
      onContinue={(selection) => completeStep(3, selection)}
    />,

    <S7SpecialRequests
      key="requests"
      onContinue={(selection) => completeStep(4, selection)}
    />,

    <div key="review-sign" className="space-y-6">
      {!showBankID && !signCompleted && (
        <S8Review
          completedSteps={completedSteps}
          onConfirm={handleReviewConfirm}
        />
      )}

      {showBankID && !signCompleted && (
        <div className="dt-keep-site-style">
          <BankID
            bookingRequest={bookingRequest}
            onContinue={handleSignComplete}
          />
        </div>
      )}

      {signCompleted && (
        <div className="rounded-[22px] border border-green-200 bg-green-50 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-lg font-bold text-green-700">
              ✓
            </span>

            <div>
              <h3 className="font-bold text-green-800">
                BankID Signing Completed
              </h3>

              <p className="mt-1 text-sm text-green-700">
                Your identity and booking consent have been successfully signed.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>,
  ];

  const doneCount = Object.keys(completedSteps).filter(
    (key) => Number(key) < 5,
  ).length;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-3">
      {steps.map((step, index) => {
        const isCompleted = Boolean(completedSteps[index]);
        const isActive = activeStep === index;

        return (
          <section
            key={step}
            ref={(element) => {
              sectionRefs.current[index] = element;
            }}
            className={`dt-card scroll-mt-24 overflow-hidden transition ${
              isActive ? "ring-2 ring-[var(--accent-blue)]" : ""
            }`}
          >
            <button
              type="button"
              onClick={() => isCompleted && editStep(index)}
              disabled={!isCompleted}
              className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left disabled:cursor-default"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
                    isCompleted
                      ? "bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm"
                      : isActive
                        ? "bg-gradient-to-br from-orange-500 to-rose-500 text-white shadow-sm"
                        : "bg-[var(--secondary-bg)] text-[var(--label-ink)]"
                  }`}
                >
                  {isCompleted ? "✓" : index + 1}
                </span>

                <div className="min-w-0">
                  <h2 className="text-base text-[var(--heading-ink)] sm:text-lg">{step}</h2>

                  {isCompleted && !isActive && (
                    <p className="mt-0.5 truncate text-sm text-[var(--label-ink)]">
                      {completedSteps[index].summary}
                    </p>
                  )}
                </div>
              </div>

              {isCompleted && !isActive && (
                <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-bold text-[var(--accent-blue)] shadow-sm ring-1 ring-[var(--border)]">
                  Edit
                </span>
              )}

              {isActive && (
                <span className="shrink-0 rounded-full bg-[hsl(20_100%_57%/0.12)] px-3 py-1 text-xs font-bold text-[var(--brand-orange)]">
                  Current
                </span>
              )}
            </button>

            <div
              hidden={!isActive}
              className="border-t border-[var(--border)] p-4 sm:p-5 [&>div>h3:first-child]:hidden [&>div>h3:first-child+*]:mt-0"
            >
              {stepComponents[index]}
            </div>
          </section>
        );
      })}
      </div>

      <aside className="lg:sticky lg:top-24">
        <div className="dt-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base text-[var(--heading-ink)]">Your booking</h2>
            <span className="text-xs font-bold text-[var(--label-ink)]">
              {doneCount} of 5 done
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--value-box-bg)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-orange-500 to-rose-500 transition-all"
              style={{ width: `${(doneCount / 5) * 100}%` }}
            />
          </div>

          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-[var(--label-ink)]">
                Motorcycle
              </dt>
              <dd className="font-semibold text-[var(--heading-ink)]">
                {motorcycle.brand} {motorcycle.model}
                {version ? (
                  <span className="block text-xs font-semibold text-[var(--heading-ink)]">
                    {version.name}
                  </span>
                ) : null}
                {dealerName ? (
                  <span className="block text-xs font-normal text-[var(--label-ink)]">
                    {dealerName}
                  </span>
                ) : null}
              </dd>
            </div>
            {steps.slice(0, 5).map((step, index) => (
              <div key={step}>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[var(--label-ink)]">
                  {step}
                </dt>
                <dd
                  className={
                    completedSteps[index]
                      ? "break-words font-semibold text-[var(--heading-ink)]"
                      : "text-[var(--text-muted)]"
                  }
                >
                  {completedSteps[index]?.summary ?? "Not chosen yet"}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </aside>
    </div>
  );
};

export default BookingFlow;
