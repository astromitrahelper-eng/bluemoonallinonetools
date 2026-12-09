export interface AffiliatePartnerItem {
  id: string;
  titleEn: string;
  titleAs: string;
  storeName: string;
  categoryTag: string;
  descriptionEn: string;
  descriptionAs: string;
  priceNote?: string;
  affiliateUrl: string;
  ctaText: string;
  placement: 'all' | 'business' | 'pdf-image' | 'home';
  active: boolean;
  clicks: number;
  createdAt: string;
}

// Permanent affiliate links provided by the site owner can be listed here
// or managed dynamically from /admin -> Affiliate Links.
export const BUILT_IN_AFFILIATES: AffiliatePartnerItem[] = [
  {
    id: 'aff-pro365-fitness-kit',
    titleEn: 'PRO365 Home Fitness Equipment Kit (6-in-1 Workout Set)',
    titleAs: 'PRO365 হ’ম ফিটনেছ ইকুইপমেণ্ট কিট (৬-ইন-১ ৱৰ্কআউট ছেট)',
    storeName: 'Amazon India',
    categoryTag: 'Fitness & Health',
    descriptionEn:
      '6-in-1 full body gym combo with Ab Roller Wheel, Resistance Bands, Jump Rope, Push-Up Bars, Tummy Twister & Spring Chest Expander for men & women.',
    descriptionAs:
      'Ab Roller Wheel, Resistance Bands, Jump Rope, Push-Up Bars, Tummy Twister আৰু Spring Chest Expander সহ সম্পূৰ্ণ ৬-ইন-১ হ’ম জিম কিট।',
    affiliateUrl: 'https://www.amazon.in/PRO365-Home-Fitness-Equipment-Kit/dp/B0G64HDRN1?tag=bluemoon0da-21',
    ctaText: 'View on Amazon',
    placement: 'home',
    active: true,
    clicks: 0,
    createdAt: '2026-12-09T05:16:38.000Z',
  },
];
