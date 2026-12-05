import React from 'react';
import { HelpCircle, Info, Mail, ShieldCheck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/common/Button';

const INFO_CONTENT: Record<
  string,
  { title: string; subtitle: string; sections: { heading: string; body: string }[] }
> = {
  about: {
    title: 'About NOVA Streams',
    subtitle: "Don't Just Book a Seat. Experience the Best View.",
    sections: [
      {
        heading: 'Precision Seat Discovery',
        body: 'NOVA Streams combines a mathematical sightline scoring engine with an interactive 3D cinema auditorium so moviegoers can evaluate screen angle, distance, and comfort before booking.',
      },
      {
        heading: 'Built for Bukhara Cinemas',
        body: 'NOVA Streams powers premier theatre discovery and digital QR ticketing exclusively for Ark Cinema (2K, Dolby 5.1) and Kino Theatre (4K, Dolby 7.1) in Bukhara, Uzbekistan.',
      },
      {
        heading: 'Merchant Onboarding Details (Configurable)',
        body: 'Operator Entity: [Legal Entity Name Pending Registration] • Tax ID (STIR/INN): [Pending Local Filing] • Region: Bukhara, Uzbekistan • Currency: UZS.',
      },
    ],
  },
  contact: {
    title: 'Contact NOVA Streams',
    subtitle: '24/7 Concierge & Merchant Onboarding',
    sections: [
      {
        heading: 'Customer Concierge (Bukhara)',
        body: 'Email concierge@novastreams.uz or call +998 65 224 00 88 for assistance with Ark Cinema and Kino Theatre bookings, refunds, or digital QR passes (Timezone: Asia/Tashkent).',
      },
      {
        heading: 'Theatre & Payment Operations',
        body: 'Bukhara Operations Desk: partners@novastreams.uz • Bukhara Region, Uzbekistan.',
      },
    ],
  },
  'public-offer': {
    title: 'Public Offer (Ommaviy Oferta)',
    subtitle: 'NOVA Streams Uzbekistan Electronic Ticketing Agreement',
    sections: [
      {
        heading: '1. Subject of the Offer',
        body: 'This public offer governs online reservation, seat locking, and electronic QR ticketing services for Ark Cinema and Kino Theatre in Bukhara, Uzbekistan in Uzbekistani Som (UZS).',
      },
      {
        heading: '2. Fiscal Receipts & Taxes',
        body: 'Fiscalization and applicable VAT/turnover taxes follow local Uzbekistan tax rules and the approved payment provider configuration. Exact statutory tax rates must be confirmed with the local accountant prior to production launch.',
      },
    ],
  },
  'payment-policy': {
    title: 'Payment Policy',
    subtitle: 'Supported Uzbekistan & International Gateways',
    sections: [
      {
        heading: 'Supported Methods & Gateways',
        body: 'NOVA Streams supports local Uzcard, HUMO, Click, Payme, and Uzum Bank methods, as well as Visa and Mastercard where approved by the merchant gateway agreement (Uzum Bank, Octo, GlobalPay, Click, Payme).',
      },
      {
        heading: 'Security & Credential Handling',
        body: 'All card and wallet authorizations occur on provider-hosted pages or via signed server-to-server verification. NOVA Streams never collects or stores raw card numbers, CVVs, or OTP codes.',
      },
    ],
  },
  'refund-policy': {
    title: 'Refund Policy',
    subtitle: 'Eligibility, Processing & Provider Settlement Rules',
    sections: [
      {
        heading: 'Refund Eligibility',
        body: 'Eligible cancellations requested prior to the venue cutoff window may receive a refund minus any configurable cancellation/service fee disclosed on checkout. Automatic vs. manual refunds depend on the selected provider and merchant agreement.',
      },
      {
        heading: 'Processing Timeline',
        body: 'Verified refunds are credited back to the original payment source (Uzcard, HUMO, Click, Payme, Uzum Bank, or card) per provider settlement timelines.',
      },
    ],
  },
  'cancellation-policy': {
    title: 'Ticket Cancellation Policy',
    subtitle: 'Showtime Cutoffs & Temporary Seat Locks',
    sections: [
      {
        heading: 'Temporary Checkout Locks',
        body: 'Selected seats are held temporarily during checkout. Unpaid locks automatically expire and release seats back to the auditorium map.',
      },
      {
        heading: 'Ticket Cancellation',
        body: 'Confirmed tickets can be cancelled from Profile > My Bookings subject to showtime cutoff rules and configurable cancellation charges.',
      },
    ],
  },
  help: {
    title: 'Help Centre',
    subtitle: 'Answers to common booking & Smart Seat Finder questions',
    sections: [
      {
        heading: 'How does Smart Seat Finder work?',
        body: 'Each available seat is scored out of 100 across Centre Alignment (30%), Ideal Screen Distance (25%), Viewing Angle (20%), Group Seating (15%), and Price Preference (10%).',
      },
      {
        heading: 'Can I cancel a booking?',
        body: 'Confirmed reservations can be cancelled from Profile > My Bookings subject to our Ticket Cancellation Policy.',
      },
    ],
  },
  terms: {
    title: 'Terms and Conditions',
    subtitle: 'NOVA Streams Platform Usage Guidelines',
    sections: [
      {
        heading: 'Sandbox / Test Mode Disclosure',
        body: 'Gateways without active production merchant credentials run in Sandbox Mock mode. No real production financial charges are processed without official onboarding.',
      },
      {
        heading: 'Ticketing & Admission',
        body: 'Digital QR tickets carry a signed booking reference verified at Ark Cinema and Kino Theatre entry gates. Please arrive 15 minutes before showtime.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'Your Data & Payment Security',
    sections: [
      {
        heading: 'Payment Safety',
        body: 'NOVA Streams never stores raw card numbers, CVVs, or OTPs. Payments are processed via tokenized Uzbekistan and international gateway adapters.',
      },
      {
        heading: 'Booking Data',
        body: 'Customer contact details (name, +998 phone, email) are used solely for reservation delivery and support notifications.',
      },
    ],
  },
};

export const InfoPage: React.FC = () => {
  const { slug = 'about' } = useParams<{ slug: string }>();
  const content = INFO_CONTENT[slug] ?? INFO_CONTENT.about;

  const Icon =
    slug === 'help'
      ? HelpCircle
      : slug === 'contact'
      ? Mail
      : slug === 'privacy' ||
        slug === 'terms' ||
        slug === 'refund-policy' ||
        slug === 'payment-policy' ||
        slug === 'cancellation-policy' ||
        slug === 'public-offer'
      ? ShieldCheck
      : Info;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-cinematic sm:p-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--primary-soft)] text-[var(--primary)]">
          <Icon className="h-6 w-6" />
        </div>

        <h1 className="font-heading mt-4 text-3xl font-bold text-[var(--text-heading)]">
          {content.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{content.subtitle}</p>

        <div className="mt-8 space-y-5">
          {content.sections.map((sec) => (
            <div
              key={sec.heading}
              className="rounded-2xl border border-[var(--border)] bg-[#F8FAFC] p-5"
            >
              <h2 className="font-heading text-lg font-semibold text-[var(--text-heading)]">
                {sec.heading}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-body)]">{sec.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/movies">
            <Button>Explore Movies</Button>
          </Link>
          <Link to="/">
            <Button variant="secondary">Back to Home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
