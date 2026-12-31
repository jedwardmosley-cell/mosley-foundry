"use client";
import { useActionState } from "react";
import { deleteMyAccount, type DeleteAccountState } from "@/app/actions/participant";
import { DELETE_ACCOUNT } from "@/content/legal";

/** Delete my account: needs the email address typed, because it cannot be undone. */
export function DeleteAccountForm() {
  const [s, action, pending] = useActionState<DeleteAccountState, FormData>(deleteMyAccount, undefined);
  return (
    <details className="rounded-2xl border border-alert/40 bg-card p-5">
      <summary className="cursor-pointer h3 !text-alert">{DELETE_ACCOUNT.title}</summary>
      <p className="mt-3 text-[15px]">{DELETE_ACCOUNT.body}</p>
      <p className="mt-2 text-sm text-ink-soft">{DELETE_ACCOUNT.keep}</p>
      <form action={action} className="mt-4 space-y-3">
        <label className="block">
          <span className="label">{DELETE_ACCOUNT.confirm}</span>
          <input name="confirm" type="email" autoComplete="off" className="input max-w-[320px]" />
        </label>
        {s?.error && <p role="alert" className="text-sm text-alert">{s.error}</p>}
        <button disabled={pending} className="btn bg-alert text-white hover:bg-alert/90">{pending ? "Deleting..." : DELETE_ACCOUNT.button}</button>
      </form>
    </details>
  );
}
