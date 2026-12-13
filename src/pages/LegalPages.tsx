import React from 'react';
import { useApp } from '../context/AppContext';

interface PolicyLink {
  label: string;
  href: string;
}

interface PolicySection {
  h: string;
  p: string;
  links?: PolicyLink[];
}

function PolicyShell({ title, updated, sections }: { title: string; updated: string; sections: PolicySection[] }) {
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
            {s.links && s.links.length > 0 && (
              <div className="flex flex-wrap gap-4 pt-1">
                {s.links.map((lnk) => (
                  <a
                    key={lnk.href}
                    href={lnk.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    {lnk.label} →
                  </a>
                ))}
              </div>
            )}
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
      updated="December 2026"
      sections={[
        {
          h: '1. Overview & Local-First Processing',
          p: 'BLUEMOON CK ENTERPRISES (blumoonckenterprise.org) respects your privacy. Image, PDF, Text, Developer, Calculator, SEO, Business, and File Utility tools execute directly inside your browser whenever possible. Files uploaded for local browser tools are never transferred to external storage servers.',
        },
        {
          h: '2. Google AdSense & Third-Party Advertising Cookies',
          p: 'We use Google AdSense (publisher ID pub-1753273427496061) to display advertisements that keep our 100+ digital tools free. Third-party vendors, including Google, use cookies (such as the DoubleClick / DART cookie) to serve ads based on your prior visits to blumoonckenterprise.org or other websites on the Internet. Google’s use of advertising cookies enables it and its partners to serve personalized ads based on your browsing history.',
          links: [
            { label: 'Opt out via Google Ads Settings', href: 'https://adssettings.google.com' },
            { label: 'How Google uses data on partner sites', href: 'https://policies.google.com/technologies/partner-sites' },
            { label: 'Network Advertising / AboutAds Opt-Out', href: 'https://www.aboutads.info/choices/' },
          ],
        },
        {
          h: '3. Analytics & Standard Log Information',
          p: 'We use aggregated web analytics (Google Analytics) and standard server access logs (browser type, referring URL, language preference, and anonymized usage counts) to maintain uptime, prevent abuse, and improve tool performance.',
        },
        {
          h: '4. AI Tool Requests & Account Data',
          p: 'When you run an AI-powered tool, your prompt text is transmitted securely over HTTPS to our backend (/api/ai/run) solely to return an AI response. If you create an account or submit our Contact Us form, we collect your name, email address, saved favorites, and history with salted password hashes and never sell personal data to third parties.',
        },
        {
          h: '5. User Privacy Rights & Children’s Information',
          p: 'In accordance with applicable privacy regulations (including India’s Digital Personal Data Protection Act and GDPR principles), you may opt out of personalized advertising, clear local browser storage anytime, or request deletion of your account data. Our platform is intended for general audiences and does not knowingly collect personal information from children under 13.',
        },
        {
          h: '6. Contact for Privacy Inquiries',
          p: 'For privacy, data deletion, or consent inquiries, email blumoonckenterprise@gmail.com or write to BLUEMOON CK ENTERPRISES, Hojai, Assam, India – 782428.',
        },
      ]}
    />
  );
}

export function TermsPage() {
  return (
    <PolicyShell
      title="Terms and Conditions"
      updated="December 2026"
      sections={[
        {
          h: '1. Acceptance of Terms',
          p: 'By accessing blumoonckenterprise.org and its online tools, you agree to use the platform lawfully and ethically without attempting automated scraping, DDoS attacks, ad-fraud, or unauthorized server access.',
        },
        {
          h: '2. Intellectual Property',
          p: 'The platform design, brand identity (BLUEMOON CK ENTERPRISES), and original software created by CK Publisher remain the property of BLUEMOON CK ENTERPRISES. You retain full ownership of all outputs, documents, invoices, and images you generate.',
        },
        {
          h: '3. Advertising & External Links',
          p: 'Our website may display Google AdSense advertisements and clearly disclosed affiliate partner recommendations. External websites linked from ads or partner cards are operated independently under their own terms and privacy policies.',
        },
        {
          h: '4. Service Availability',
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
          p: 'All core digital tools on this platform remain free to use regardless of any partner recommendations or advertisements. Product prices, availability, warranties, and shipping terms on third-party merchant websites are governed solely by those respective merchants.',
        },
      ]}
    />
  );
}

export function CookiePolicyPage() {
  return (
    <PolicyShell
      title="Cookie & Browser Storage Policy"
      updated="December 2026"
      sections={[
        {
          h: '1. Essential Preferences & Local Storage',
          p: 'We use browser localStorage strictly to remember your chosen interface language (English or অসমীয়া), Light/Dark theme preference, cookie notice acknowledgment, and guest favorite/recent tool lists. Authentication tokens are held strictly in active application memory.',
        },
        {
          h: '2. Google AdSense & Advertising Cookies',
          p: 'To keep our tools free, Google AdSense and its certified ad-technology partners may place and read cookies on your browser or use web beacons to measure ad performance and deliver relevant advertisements. You may manage or opt out of personalized ad cookies anytime.',
          links: [
            { label: 'Google Ads Personalization Settings', href: 'https://adssettings.google.com' },
            { label: 'Google Advertising Cookies Overview', href: 'https://policies.google.com/technologies/ads' },
          ],
        },
        {
          h: '3. Managing or Disabling Cookies',
          p: 'You can disable or clear cookies at any time through your web browser settings (Chrome, Edge, Firefox, Safari). Disabling third-party advertising cookies will still allow you to use all core local tools on blumoonckenterprise.org.',
        },
      ]}
    />
  );
}

export function RefundPolicyPage() {
  return (
    <PolicyShell
      title="Refund Policy"
      updated="December 2026"
      sections={[
        {
          h: '1. Free Platform Access',
          p: 'All 100+ core multi-tools on BLUEMOON CK ENTERPRISES are provided free of charge. No payment is required for standard tool usage.',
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
