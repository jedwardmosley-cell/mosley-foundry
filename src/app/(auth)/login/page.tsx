import { AuthForm } from "@/components/AuthForm";
import { db } from "@/lib/db";
import { DELETE_ACCOUNT } from "@/content/legal";

export const metadata = { title: "Sign in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string; requested?: string; deleted?: string }> }) {
  const { next, reset, requested, deleted } = await searchParams;
  const demo = (await db.user.count({ where: { isDemo: true } }).catch(() => 0)) > 0;
  return (
    <>
      {deleted && <p role="status" className="mb-5 notice">{DELETE_ACCOUNT.done}</p>}
      {reset && <p role="status" className="mb-5 notice text-link">Your password is changed. Sign in with the new one.</p>}
      {requested && <p role="status" className="mb-5 notice">Thanks. Your account is waiting for approval. You&apos;ll get an email when it&apos;s ready, and then you can sign in here.</p>}
      <AuthForm mode="login" next={next} />
      {demo && <div className="mt-10 rounded-xl border border-line bg-card p-4 text-[13px] text-ink-soft">
        <p className="font-medium text-ink">Demo accounts (fictional people)</p>
        <p className="mt-1">Password for all: <code>demo-password-1</code></p>
        <ul className="mt-2 space-y-0.5">
          <li>dana@demo.bothhands.app (participant, Leading Others)</li>
          <li>marcus@demo.bothhands.app (participant, Entrepreneurial)</li>
          <li>coach@demo.bothhands.app (coach)</li>
          <li>admin@demo.bothhands.app (program admin)</li>
        </ul>
      </div>}
    </>
  );
}
