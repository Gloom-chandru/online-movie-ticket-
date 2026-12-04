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
    ],
  },
  contact: {
    title: 'Contact NOVA Streams',
    subtitle: '24/7 Concierge & Partner Onboarding',
    sections: [
      {
        heading: 'Customer Concierge (Bukhara)',
        body: 'Email concierge@novastreams.uz or call +998 65 224 00 88 for assistance with Ark Cinema and Kino Theatre bookings, refunds, or digital passes.',
      },
      {
        heading: 'Venue Operations',
        body: 'Bukhara Theatre Operations Team: partners@novastreams.uz • Bukhara Region, Uzbekistan.',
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
        body: 'Upcoming reservations can be cancelled from your Profile > My Bookings dashboard up to 2 hours prior to showtime.',
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    subtitle: 'NOVA Streams Platform Usage Guidelines',
    sections: [
      {
        heading: 'Demo Environment Notice',
        body: 'This frontend build uses simulated theatre schedules, local browser storage, and test checkout flows. No live financial charges occur.',
      },
      {
        heading: 'Ticketing & Admission',
        body: 'Digital QR tickets are verified at theatre entry gates. Please arrive 15 minutes before showtime.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'Your Data & Payment Security',
    sections: [
      {
        heading: 'Payment Safety',
        body: 'NOVA Streams never stores raw card numbers on client devices. Checkout supports Uzcard, Humo, Payme, Click, and international Visa/Mastercard in Uzbekistani Som (UZS).',
      },
      {
        heading: 'Booking Persistence',
        body: 'Reservation seats are validated transactionally against Ark Cinema and Kino Theatre auditoriums to prevent double booking.',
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
      : slug === 'privacy' || slug === 'terms'
      ? ShieldCheck
      : Info;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--primary)]/40 bg-[var(--surface)] text-[var(--primary)]">
          <Icon className="h-6 w-6" />
        </div>
        <h1 className="font-heading mt-4 text-3xl font-bold text-[var(--text-heading)]">{content.title}</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{content.subtitle}</p>

        <div className="mt-8 space-y-5">
          {content.sections.map((sec) => (
            <div key={sec.heading} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <h2 className="font-heading text-lg font-semibold text-[var(--primary)]">{sec.heading}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-heading)]/90">{sec.body}</p>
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
