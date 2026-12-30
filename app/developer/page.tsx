import type { Metadata } from "next"
import { PublicDeveloperPage } from "@/components/developer/PublicDeveloperPage"

export const metadata: Metadata = {
  title: "Dropshipping API for African Sellers | OmniFlow85 Developers",
  description:
    "OmniFlow85 is the first product API in Africa for dropshipping. Read a wholesale catalog, place orders from your own store, and let the platform ship to your customer.",
  keywords: [
    "dropshipping API Africa",
    "dropshipping Nigeria",
    "product API Africa",
    "wholesale catalog API",
    "order API Nigeria",
    "OmniFlow85 developer",
    "85Gifts API",
  ],
  openGraph: {
    title: "Dropshipping with the first product API in Africa | OmniFlow85",
    description:
      "A simple dropshipping API for sellers. Read the wholesale catalog, place an order, and we ship it to your customer.",
    type: "website",
  },
}

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "What is the OmniFlow85 product API?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "It is a dropshipping product API for sellers. Your own system can read a shared gift and product catalog, place an order for your customer, and let OmniFlow85 ship it. This is the first product API in Africa.",
      },
    },
    {
      "@type": "Question",
      name: "Who is the product API for?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "It is for dropshippers, vendors, and developers who already sell on a website, an app, or a social shop, and want products, pricing, and delivery handled through one API.",
      },
    },
    {
      "@type": "Question",
      name: "How do I get an API key?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Create an OmniFlow85 account, open Developer in your dashboard, create an application, and create a key. Store the key on your server.",
      },
    },
    {
      "@type": "Question",
      name: "Can I use this API for dropshipping in Nigeria and across Africa?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. List the catalog in your own shop, collect payment from your customer, then place the wholesale order through the API. OmniFlow85 ships the parcel to the address you send.",
      },
    },
    {
      "@type": "Question",
      name: "Who pays for an API order?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Your customer pays you. When your server places the order, the wholesale total is taken from the money you added to your wallet. Delivery is included.",
      },
    },
  ],
}

export default function DeveloperPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PublicDeveloperPage />
    </>
  )
}
