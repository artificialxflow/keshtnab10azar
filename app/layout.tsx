import type { Metadata } from 'next';
import './globals.css';
import { AppProviders } from '@/components/providers/AppProviders';

export const metadata: Metadata = {
  title: 'کشت‌ناب فریدونکنار | فروش مستقیم برنج اصیل و حسابداری شالیکوبی',
  description:
    'پلتفرم جامع فروش مستقیم برنج اصیل فریدونکنار، مدیریت انبار شلتوک و تبدیل شالیکوبی، حسابداری کشاورزی-بنکداری و اتصال یکپارچه به ترب، باسلام، ایتا، روبیکا و اینستاگرام.',
  icons: {
    icon: '/favicon.svg',
  },
  openGraph: {
    title: 'کشت‌ناب فریدونکنار | فروش مستقیم برنج اصیل و حسابداری شالیکوبی',
    description:
      'خرید بی‌واسطه برنج طارم هاشمی، محلی، دم‌سیاه و کشت دوم فریدونکنار همراه با سامانه مدیریت شالیکوبی و حسابداری.',
    type: 'website',
    locale: 'fa_IR',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'کشت‌ناب فریدونکنار | فروش مستقیم برنج و حسابداری شالیکوبی',
    description:
      'پلتفرم جامع فروش مستقیم برنج اصیل فریدونکنار و مدیریت هوشمند شالیکوبی.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="min-h-screen bg-[#FAFAF9] text-[#1C1917] antialiased selection:bg-[#14532D]/15 selection:text-[#14532D]" suppressHydrationWarning>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
