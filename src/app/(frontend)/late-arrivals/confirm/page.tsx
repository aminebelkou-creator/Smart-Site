import type { Metadata } from "next"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Confirm message received",
  robots: { index: false, follow: false },
}

export default async function ConfirmPage({ searchParams }: { searchParams: Promise<{ token?: string; state?: string }> }) {
  const { token, state } = await searchParams

  return (
    <main className="mx-auto max-w-xl px-6 py-16 text-center">
      <h1 className="text-3xl font-semibold text-primary">American Group International</h1>
      {state === "done" ? (
        <p className="mt-6 text-lg text-primary-700">Thank you. The school now knows that you received the message.</p>
      ) : token && state !== "invalid" ? (
        <form method="post" action="/api/late-arrivals/confirm" className="mt-6">
          <input type="hidden" name="token" value={token} />
          <p className="text-lg text-primary-700">Press the button to tell the school that you received the message about your child.</p>
          <button type="submit" className="mt-6 rounded-lg bg-primary px-6 py-4 text-lg font-semibold text-white">
            I received the message
          </button>
        </form>
      ) : (
        <p className="mt-6 text-lg text-primary-700">This link is not valid. Please reply to the school email instead.</p>
      )}
    </main>
  )
}
