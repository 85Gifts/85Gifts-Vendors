"use client"

import Link from "next/link"
import { PublicFooter } from "@/components/public-footer"
import { PublicNavbar } from "@/components/public-navbar"
import { useVendorAuth } from "@/contexts/VendorAuthContext"

const steps = [
  {
    number: "01",
    title: "Create a key",
    body: "Sign in, open Developer, and create an application. That application holds the keys your server will use.",
  },
  {
    number: "02",
    title: "Read the catalog",
    body: "Your server asks for products, prices, and stock. The prices you see are wholesale prices in naira.",
  },
  {
    number: "03",
    title: "Place the order",
    body: "When your customer buys, your server sends the product, the quantity, and the delivery address. The wholesale total is taken from your funded wallet.",
  },
  {
    number: "04",
    title: "We ship it",
    body: "The platform packs and delivers the parcel to your customer. You follow the order until it is delivered.",
  },
]

const jobs = [
  {
    title: "Catalog API",
    body: "List products, open one product, and keep a local copy in sync. Use this to show the catalog in your own shop, app, or website.",
    points: ["Search and filter products", "See wholesale prices and variants", "Stay current with a changes feed"],
  },
  {
    title: "Orders API",
    body: "Quote an order, place it, and check its status. Your customer pays you. You pay the wholesale cost from your wallet.",
    points: ["Check the cost before you order", "Place and cancel before dispatch", "Read the tracking number once it ships"],
  },
]

const faqs = [
  {
    question: "What is the OmniFlow85 product API?",
    answer:
      "It is a product API for sellers. Your own system can read a shared gift and product catalog, place an order for your customer, and let OmniFlow85 ship it. This is the first product API in Africa.",
  },
  {
    question: "Who is the product API for?",
    answer:
      "It is for vendors and developers who already sell somewhere else, such as a website, an app, or a social shop, and want products, pricing, and delivery handled through one API.",
  },
  {
    question: "How do I get an API key?",
    answer:
      "Create an OmniFlow85 account, open Developer in your dashboard, create an application, and create a key. The full key is shown once. Store it on your server.",
  },
  {
    question: "Who pays for an API order?",
    answer:
      "Your customer pays you, at the price you set. When your server places the order, the wholesale total is taken from the money you added to your wallet. Delivery is included.",
  },
  {
    question: "Can I call the API from a website in the browser?",
    answer:
      "Call it from your own server. A key in a browser or a mobile app can be copied by anyone who opens that page.",
  },
]

export function PublicDeveloperPage() {
  const { isAuthenticated, loading: authLoading } = useVendorAuth()
  const signedIn = !authLoading && isAuthenticated
  const accountHref = signedIn ? "/dashboard/developer" : "/login?tab=signup"
  const accountLabel = signedIn ? "Open Developer" : "Get an API key"

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PublicNavbar />

      <main>
        <section className="mx-auto max-w-5xl px-4 pb-16 pt-28 sm:px-6 lg:px-8">
          <p className="text-sm font-medium text-blue-500">Developers</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
            The first product API in Africa
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            OmniFlow85 gives your business a simple product API. Read a wholesale
            catalog, place an order for your customer, and we ship it. You keep
            the relationship with the buyer. We handle the products and the delivery.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href={accountHref}
              className="inline-flex h-11 items-center justify-center rounded-md bg-blue-500 px-5 text-sm font-medium text-white hover:bg-blue-600"
            >
              {accountLabel}
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex h-11 items-center justify-center rounded-md border px-5 text-sm font-medium hover:bg-accent"
            >
              See how it works
            </a>
          </div>
        </section>

        <section className="border-y bg-muted/40">
          <div className="mx-auto grid max-w-5xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-3 lg:px-8">
            <div>
              <h2 className="text-lg font-semibold">Sell without holding stock</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                The catalog is shared and kept up to date. You list the products
                in your own channel and set your own selling price.
              </p>
            </div>
            <div>
              <h2 className="text-lg font-semibold">One order, one wallet debit</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Your server places the order. The wholesale total leaves your
                funded wallet at once. Your customer never sees that cost.
              </p>
            </div>
            <div>
              <h2 className="text-lg font-semibold">Delivery is handled for you</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Send the customer’s name, phone, and address. The platform
                dispatches the parcel and you can read the tracking number.
              </p>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold">How the product API works</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Four steps take you from a key to a delivered order. Your server
            does the talking. A person on your team only sets up the key and
            funds the wallet.
          </p>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2">
            {steps.map((step) => (
              <li key={step.number} className="rounded-2xl border p-6">
                <p className="text-sm font-medium text-blue-500">{step.number}</p>
                <h3 className="mt-2 text-xl font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-y bg-muted/40">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold">Two APIs, one catalog</h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Start by reading products. Turn on ordering when you are ready
              for your server to place orders and spend from the wallet.
            </p>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {jobs.map((job) => (
                <article key={job.title} className="rounded-2xl border bg-background p-6">
                  <h3 className="text-xl font-semibold">{job.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {job.body}
                  </p>
                  <ul className="mt-4 space-y-2 text-sm">
                    {job.points.map((point) => (
                      <li key={point} className="flex gap-2">
                        <span className="text-blue-500">•</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold">Built to be called from your server</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border p-6">
              <h3 className="text-lg font-semibold">A key for each integration</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Create one application for each shop or system. Give a key only
                the access it needs. A key that can place orders can spend your
                funded wallet balance, so keep that key on your server.
              </p>
            </div>
            <div className="rounded-2xl border p-6">
              <h3 className="text-lg font-semibold">Retries stay safe</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Give every order your own reference. If a request times out,
                send the same reference again. The wallet is charged once, and
                you get the same order back.
              </p>
            </div>
            <div className="rounded-2xl border p-6">
              <h3 className="text-lg font-semibold">Prices come from the catalog</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                The API uses the live wholesale price. Quote an order first if
                you want to see the total and whether the wallet can cover it.
              </p>
            </div>
            <div className="rounded-2xl border p-6">
              <h3 className="text-lg font-semibold">Follow the order yourself</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Ask for the order every few minutes. The status moves from
                pending to shipped to delivered, and the tracking number appears
                once the parcel is dispatched.
              </p>
            </div>
          </div>
        </section>

        <section className="border-y bg-muted/40">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold">Questions about the product API</h2>
            <div className="mt-8 divide-y rounded-2xl border bg-background">
              {faqs.map((faq) => (
                <article key={faq.question} className="px-6 py-5">
                  <h3 className="font-semibold">{faq.question}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {faq.answer}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-16 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold">Start with a key</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Create an account, open Developer, and make your first application.
            The catalog is ready to read as soon as you have a key.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={accountHref}
              className="inline-flex h-11 items-center justify-center rounded-md bg-blue-500 px-5 text-sm font-medium text-white hover:bg-blue-600"
            >
              {signedIn ? "Open Developer" : "Create an account"}
            </Link>
            {!signedIn && (
              <Link
                href="/login"
                className="inline-flex h-11 items-center justify-center rounded-md border px-5 text-sm font-medium hover:bg-accent"
              >
                Sign in
              </Link>
            )}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  )
}
