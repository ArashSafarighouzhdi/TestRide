"use client";

import { useActionState } from "react";

import type { FormState } from "@/actions/dealer-motorcycle-actions";

const ActionForm = ({
  action,
  children,
  className,
  confirmMessage,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
  confirmMessage?: string;
}) => {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(event) => {
        if (confirmMessage && !window.confirm(confirmMessage)) {
          event.preventDefault();
        }
      }}
    >
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>

      {pending && (
        <p className="basis-full text-sm text-[var(--label-ink)]">Saving...</p>
      )}
      {!pending && state?.error && (
        <p className="basis-full text-sm font-semibold text-red-600">
          {state.error}
        </p>
      )}
      {!pending && state?.success && (
        <p className="basis-full text-sm font-semibold text-green-700">
          {state.success}
        </p>
      )}
    </form>
  );
};

export default ActionForm;
