import React from 'react';
import { useApp } from '../context/AppContext';

function PolicyShell({ title, updated, sections }: { title: string; updated: string; sections: { h: string; p: string }[] }) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
          BLUEMOON CK ENTERPRISES · Last Updated {updated}
        </p>
        <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-1">{title}</h1>
      </div>
      <div className="space-y-6">
        {sections.map((s) => (
          <section key={s.h} className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{s.h}</h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">{s.p}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <PolicyShell
      title="Privacy Policy"
      updated="November 2026"
      sections={[
        {
          h: '1. Local-First Processing',
          p: 'BLUEMOON CK ENTERPRISES processes Image, PDF, Text, Developer, Calculator, SEO, Business, and File Utility inputs directly inside your browser whenever possible. Uploaded documents and images for local tools are not transmitted to external storage servers.',
        },
        {
          h: '2. AI Tool Requests',
          p: 'When you run an AI-powered tool, your prompt text is sent over HTTPS to our backend endpoint (/api/ai/run) solely to obtain a response from the AI service. We do not sell user prompts or personal information.',
        },
        {
          h: '3. Account & Contact Data',
          p: 'If you register an account or submit the Contact Us form, we store your name, email address, saved favorites, and usage history securely using salted password hashes.',
        },
        {
          h: '4. Contact for Privacy Inquiries',
          p: 'For data deletion or privacy requests, email blumoonckenterprise@gmail.com or write to BLUEMOON CK ENTERPRISES, Hojai, Assam, India – 782428.',
        },
      ]}
    />
  );
}

export function TermsPage() {
  return (
    <PolicyShell
      title="Terms and Conditions"
      updated="November 2026"
      sections={[
        {
          h: '1. Acceptance of Terms',
          p: 'By accessing blumoonckenterprise.org and its 100 online tools, you agree to use the platform lawfully and ethically without attempting automated abuse or unauthorized server access.',
        },
        {
          h: '2. Intellectual Property',
          p: 'The platform design, brand identity (BLUEMOON CK ENTERPRISES), and software architecture created by CK Publisher remain the property of BLUEMOON CK ENTERPRISES. You retain full ownership of all outputs, documents, invoices, and images you generate.',
        },
        {
          h: '3. Service Availability',
          p: 'We strive for continuous availability across desktop and mobile devices, while reserving the right to update, improve, or maintain tools as needed.',
        },
      ]}
    />
  );
}

export function DisclaimerPage() {
  return (
    <PolicyShell
      title="Disclaimer & Affiliate Disclosure"
      updated="December 2026"
      sections={[
        {
          h: '1. General Information & Calculations',
          p: 'Financial, tax (GST), loan (EMI), and health (BMI) calculators are provided for informational and estimation purposes. Verify critical filings with a certified chartered accountant or qualified professional.',
        },
        {
          h: '2. AI-Generated Outputs',
          p: 'AI Text, Translation, Study, and Social Media tools generate automated outputs that should be reviewed by the user for factual accuracy before publication.',
        },
        {
          h: '3. Affiliate Links & Partner Recommendations',
          p: 'As an Amazon Associate I earn from qualifying purchases. BLUEMOON CK ENTERPRISES (blumoonckenterprise.org) participates in affiliate marketing programs such as Amazon Associates India, Flipkart, and partner services. Links in our "Recommended Products & Partners" sections are affiliate links marked with rel="sponsored", meaning we may earn a small commission on qualifying purchases at zero additional cost to you.',
        },
        {
          h: '4. External Merchant Responsibility',
          p: 'All core digital tools on this platform remain free to use regardless of any partner recommendations. Product prices, availability, warranties, and shipping terms on third-party merchant websites are governed solely by those respective merchants.',
        },
      ]}
    />
  );
}

export function CookiePolicyPage() {
  return (
    <PolicyShell
      title="Cookie & Browser Storage Policy"
      updated="November 2026"
      sections={[
        {
          h: '1. Essential Preferences',
          p: 'We use local browser storage strictly to remember your chosen interface language (English or অসমীয়া), Light/Dark theme preference, and guest favorite/recent tool lists.',
        },
        {
          h: '2. Security',
          p: 'Authentication session tokens are held strictly in active application memory during your visit and are never stored in insecure third-party tracking cookies.',
        },
      ]}
    />
  );
}

export function RefundPolicyPage() {
  return (
    <PolicyShell
      title="Refund Policy"
      updated="November 2026"
      sections={[
        {
          h: '1. Free Platform Access',
          p: 'All 100 core multi-tools on BLUEMOON CK ENTERPRISES are provided free of charge. No payment is required for standard tool usage.',
        },
        {
          h: '2. Custom Enterprise Services',
          p: 'For custom software, publishing, or enterprise tool engagements billed directly by BLUEMOON CK ENTERPRISES, refund eligibility is governed by the signed project quotation. Contact blumoonckenterprise@gmail.com within 7 days for billing assistance.',
        },
      ]}
    />
  );
}

export function NotFoundPage() {
  const { navigate } = useApp();
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
      <p className="font-mono text-5xl font-extrabold text-blue-700 dark:text-blue-400">404</p>
      <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">Page Not Found</h1>
      <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
        The page you are looking for does not exist or may have moved.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <button type="button" onClick={() => navigate('/')} className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer">
          Back to Home
        </button>
        <button type="button" onClick={() => navigate('/tools')} className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer">
          Browse All 100 Tools
        </button>
      </div>
    </div>
  );
}
