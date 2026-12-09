export interface AffiliatePartnerItem {
  id: string;
  titleEn: string;
  titleAs: string;
  storeName: string;
  categoryTag: string;
  descriptionEn: string;
  descriptionAs: string;
  priceNote?: string;
  imageUrl?: string;
  visualVariant?: 'mirrorless-zoom' | 'dslr-telephoto';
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
    imageUrl: '/src/assets/images/aff_fitness_kit_1796824214101.jpg',
    affiliateUrl: 'https://www.amazon.in/PRO365-Home-Fitness-Equipment-Kit/dp/B0G64HDRN1?tag=bluemoon0da-21',
    ctaText: 'View on Amazon',
    placement: 'home',
    active: true,
    clicks: 0,
    createdAt: '2026-12-09T05:16:38.000Z',
  },
  {
    id: 'aff-oneplus-13s-green-silk',
    titleEn: 'OnePlus 13s (16GB+512GB, Green Silk)',
    titleAs: 'OnePlus 13s (১৬GB+৫১২GB, গ্ৰীণ চিল্ক)',
    storeName: 'Amazon India',
    categoryTag: 'Smartphones',
    descriptionEn:
      'Snapdragon 8 Elite processor, Smarter with OnePlus AI, and Lifetime Display Warranty in Green Silk finish.',
    descriptionAs:
      'Snapdragon 8 Elite প্ৰচেছৰ, OnePlus AI সুবিধা আৰু লাইফটাইম ডিছপ্লে ৱাৰেণ্টীসহ ১৬GB+৫১২GB স্মাৰ্টফোন।',
    imageUrl: '/src/assets/images/aff_green_smartphone_1796824215258.jpg',
    affiliateUrl:
      'https://www.amazon.in/dp/B0HHRM5FW8?_encoding=UTF8&th=1&pf_rd_p=bb73e5d7-f4d0-416b-b7a1-42660370fe01&pf_rd_r=F4E1GVH9K1T7FBHF09JE&linkCode=ll2&tag=bluemoon0da-21&linkId=60364a1c3e193d329ca4a0abb1294715&ref_=as_li_ss_tl',
    ctaText: 'View on Amazon',
    placement: 'home',
    active: true,
    clicks: 0,
    createdAt: '2026-12-09T05:27:23.000Z',
  },
  {
    id: 'aff-havells-hd1702-dryer',
    titleEn: 'Havells 1000W Hair Dryer (HD1702)',
    titleAs: 'Havells ১০০০W হেয়াৰ ড্ৰায়াৰ (HD1702)',
    storeName: 'Amazon India',
    categoryTag: 'Personal Care',
    descriptionEn:
      'Travel-friendly 1000W blow dry for men & women with 2 temperature settings, 360° radial inlet, and ThermoProtect.',
    descriptionAs:
      'পুৰুষ আৰু মহিলাৰ বাবে ২টা উষ্ণতা ছেটিং, ৩৬০° ৰেডিয়েল ইনলেট আৰু ThermoProtect সুবিধাসহ ১০০০W হেয়াৰ ড্ৰায়াৰ।',
    imageUrl: '/src/assets/images/aff_hair_dryer_1796824214099.jpg',
    affiliateUrl:
      'https://www.amazon.in/Havells-Temperature-Settings-ThermoProtect-HD1702/dp/B0H5L55GJY?pf_rd_r=1QVG443H7Z41GD043E11&pf_rd_p=931e0be0-840c-430f-8d31-de853221ae27&sbo=RZvfv%2F%2FHxDF%2BO5021pAnSA%3D%3D&th=1&linkCode=ll2&tag=bluemoon0da-21&linkId=b3d98c41e60549a0432be602894b9efa&ref_=as_li_ss_tl',
    ctaText: 'View on Amazon',
    placement: 'home',
    active: true,
    clicks: 0,
    createdAt: '2026-12-09T05:30:14.000Z',
  },
  {
    id: 'aff-tecnico-victory-desktop-set',
    titleEn: 'TECNICO Victory Desktop CPU Set',
    titleAs: 'TECNICO ভিক্টৰী ডেস্কটপ CPU ছেট',
    storeName: 'Amazon India',
    categoryTag: 'Desktop & Office',
    descriptionEn:
      'Complete desktop CPU combo with Intel Core i7, 16GB RAM, and Bluetooth headphone — ready for shop billing, office & study work.',
    descriptionAs:
      'Intel Core i7, ১৬GB RAM আৰু ব্লুটুথ হেডফোনসহ সম্পূৰ্ণ ডেস্কটপ CPU ছেট — দোকানৰ বিলিং, কাৰ্যালয় আৰু অধ্যয়নৰ বাবে উপযোগী।',
    imageUrl: '/src/assets/images/aff_desktop_set_1796824215307.jpg',
    affiliateUrl:
      'https://www.amazon.in/TECNICO-i7-16-Bluetooth-Headphone/dp/B0FRYD3QV9?crid=38LQMKYGW53P0&dib=eyJ2IjoiMSJ9.0YrV_7U3K6qphKyzi2kNysbr4by-H-MsgRvVPGRHwXie3IvQz6NEouJsanMDtwXi7STA1J2cz6fifBaq_3ch0RNnnDq2r7EEFtz-kEYwTrToab8m_gZGb5CKV-sKDcxitiEJxMxxCTRwXEbauqjyRI0DuhF5yRlZmm67HmSqOCCc5w9nBKx3PgisNl7CUNXTejQ0BrGDzq28CFfwVenn8ivlsOcDaS5_CiyFoKgySFo.s94DTuK5jpB9sFMCxj4NC35z8xWnIzGheMduFZ4qi3k&dib_tag=se&keywords=computer+set&qid=1796823111&sprefix=comp%2Caps%2C1509&sr=8-9-spons&aref=rQN2zJyTa5&sp_csd=d2lkZ2V0TmFtZT1zcF9tdGY&psc=1&smid=A3STYQJHCDP3T6&linkCode=ll2&tag=bluemoon0da-21&linkId=5524a96ea9f23799b661d9594bcc884a&ref_=as_li_ss_tl',
    ctaText: 'View on Amazon',
    placement: 'all',
    active: true,
    clicks: 0,
    createdAt: '2026-12-09T05:33:17.000Z',
  },
  {
    id: 'aff-vivo-v80-5g-sunrise',
    titleEn: 'vivo V80 5G (Sunrise Anthem, 8GB+128GB)',
    titleAs: 'vivo V80 5G (ছানৰাইজ এন্থেম, ৮GB+১২৮GB)',
    storeName: 'Amazon India',
    categoryTag: 'Smartphones',
    descriptionEn:
      'vivo V80 5G in Sunrise Anthem finish with 8GB RAM, 128GB storage, No Cost EMI & additional exchange offers.',
    descriptionAs:
      '৮GB RAM, ১২৮GB ষ্ট’ৰেজ, No Cost EMI আৰু অতিৰিক্ত এক্সচেঞ্জ অফাৰসহ vivo V80 5G স্মাৰ্টফোন।',
    imageUrl: '/src/assets/images/aff_sunrise_smartphone_1796824215777.jpg',
    affiliateUrl:
      'https://www.amazon.in/vivo-Sunrise-Storage-Additional-Exchange/dp/B0HJD2T8FW?pd_rd_w=CicQT&content-id=amzn1.sym.d1406b44-aa69-47e4-9270-f613e12d52dc&pf_rd_p=d1406b44-aa69-47e4-9270-f613e12d52dc&pf_rd_r=QE3REJGMSWAE3Y1JQKR0&pd_rd_wg=5dntf&pd_rd_r=37b7812f-2b25-410b-8806-21933667e91e&pd_rd_i=B0HJD2T8FW&th=1&linkCode=ll2&tag=bluemoon0da-21&linkId=1cd255954e6303e3abecbe4b5ac948f1&ref_=as_li_ss_tl',
    ctaText: 'View on Amazon',
    placement: 'home',
    active: true,
    clicks: 0,
    createdAt: '2026-12-09T05:37:00.000Z',
  },
  {
    id: 'aff-sony-zv1f-vlogging-camera',
    titleEn: 'Sony Digital Camera ZV-1F (20mm Vlog Camera)',
    titleAs: 'Sony ডিজিটেল কেমেৰা ZV-1F (ভ্লগিং কেমেৰা)',
    storeName: 'Amazon India',
    categoryTag: 'Cameras & Creators',
    descriptionEn:
      'Ultra-wide 20mm prime lens vlogging camera with Soft Skin feature, Bokeh switch & Creative Look — built for YouTubers and content creators.',
    descriptionAs:
      'ইউটিউবাৰ আৰু কণ্টেণ্ট নিৰ্মাতাসকলৰ বাবে ২০মিমি আল্ট্ৰা-ৱাইড লেন্স, Bokeh আৰু Soft Skin সুবিধাসহ ভ্লগিং কেমেৰা।',
    imageUrl: '/src/assets/images/aff_vlog_camera_1796824218352.jpg',
    affiliateUrl:
      'https://www.amazon.in/dp/B0BZJ9D5W3?pf_rd_r=3ZEVK7929CZ4ZY8QXA0M&pf_rd_p=a338b21e-a213-4ac8-911a-c7ad723396fd&pf_rd_m=A1VBAL9TL5WCBF&pf_rd_s=merchandised-search-16&pf_rd_t=&pf_rd_i=1388977031&linkCode=ll2&tag=bluemoon0da-21&linkId=44d30645e7e1f185a5b135daffd44d14&ref_=as_li_ss_tl',
    ctaText: 'View on Amazon',
    placement: 'home',
    active: true,
    clicks: 0,
    createdAt: '2026-12-09T05:39:07.000Z',
  },
  {
    id: 'aff-sony-zve10m2k-camera',
    titleEn: 'Sony Alpha ZV-E10M2K 26MP Mirrorless Camera',
    titleAs: 'Sony Alpha ZV-E10M2K ২৬MP মিৰৰলেছ কেমেৰা',
    storeName: 'Amazon India',
    categoryTag: 'Cameras & Creators',
    descriptionEn:
      '26MP APS-C interchangeable lens vlog camera with 16-50mm Power Zoom lens and 4K 60p 10-bit 4:2:2 recording for creators.',
    descriptionAs:
      '১৬-৫০মিমি পাৱাৰ জুম লেন্স, ২৬MP APS-C চেন্সৰ আৰু 4K 60p ১০-বিট ৰেকৰ্ডিংসহ পেছাদাৰী ক্ৰিয়েটৰ কেমেৰা।',
    visualVariant: 'mirrorless-zoom',
    affiliateUrl:
      'https://www.amazon.in/dp/B0DJSLJYCF?pd_rd_i=B0DJSLJYCF&pd_rd_w=51eiW&content-id=amzn1.sym.0b08ca3e-4326-4a8c-a8a5-503b9961d5ad&pf_rd_p=0b08ca3e-4326-4a8c-a8a5-503b9961d5ad&pf_rd_r=Y1TFDXPCKT892ZVNRWHK&pd_rd_wg=G4ah7&pd_rd_r=56b9365f-bca9-4de0-bb05-950e61cfc159&aref=QSiU5WKOVS&sp_csd=d2lkZ2V0TmFtZT1zcF9kZXRhaWw&th=1&linkCode=ll2&tag=bluemoon0da-21&linkId=1951928d1aebe5fb0c3518f08b1de826&ref_=as_li_ss_tl',
    ctaText: 'View on Amazon',
    placement: 'home',
    active: true,
    clicks: 0,
    createdAt: '2026-12-09T05:40:14.000Z',
  },
  {
    id: 'aff-sony-a6400m-18-135mm',
    titleEn: 'Sony Alpha ILCE-6400M 24.2MP (18-135mm Lens)',
    titleAs: 'Sony Alpha ILCE-6400M ২৪.২MP (১৮-১৩৫মিমি লেন্স)',
    storeName: 'Amazon India',
    categoryTag: 'Cameras & Creators',
    descriptionEn:
      '24.2MP APS-C mirrorless DSLR camera with 18-135mm zoom lens, Real-Time Eye Auto Focus, 4K recording & tiltable LCD.',
    descriptionAs:
      '১৮-১৩৫মিমি জুম লেন্স, ২৪.২MP APS-C চেন্সৰ, Real-Time Eye AF আৰু 4K ৰেকৰ্ডিংসহ মিৰৰলেছ কেমেৰা।',
    visualVariant: 'dslr-telephoto',
    affiliateUrl:
      'https://www.amazon.in/Sony-ILCE-6400M-Mirrorless-Digital-18-135mm/dp/B07NF5PT84?pd_rd_w=gRJcv&content-id=amzn1.sym.d1406b44-aa69-47e4-9270-f613e12d52dc&pf_rd_p=d1406b44-aa69-47e4-9270-f613e12d52dc&pf_rd_r=RT9J2XXFHJQA94PT4TRR&pd_rd_wg=N4qUd&pd_rd_r=06a36edf-d1ee-478b-a915-67c8e03de807&pd_rd_i=B07NF5PT84&th=1&linkCode=ll2&tag=bluemoon0da-21&linkId=a9a7f4c71fc1e17386c7033e699ad58b&ref_=as_li_ss_tl',
    ctaText: 'View on Amazon',
    placement: 'home',
    active: true,
    clicks: 0,
    createdAt: '2026-12-09T05:41:43.000Z',
  },
];
