// src/app/layout.js
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import MaintenanceGuard from "../components/MaintenanceGuard";
import OfflineBanner from "../components/OfflineBanner";
import AppSplash from "../components/AppSplash";
import NotificationBridge from "../components/NotificationBridge";
import MobileBackHandler from "../components/MobileBackHandler";
import NativeOAuthBridge from "../components/NativeOAuthBridge";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "BioSight",
  description: "An AI Powered Mindoro Wild Life Identification, Monitoring and Shared Educational Platform",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "BioSight",
  },
};

export const viewport = {
  themeColor: "#10b981", 
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js');
                });
              }
              try {
                if (localStorage.getItem('biosight_dark') === 'true') {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-stone-50 dark:bg-emerald-950 text-gray-900 dark:text-white transition-colors duration-500 biosight-splash-shell`}
      >
        <AppSplash />
        <OfflineBanner />
        <MaintenanceGuard>
          <NotificationBridge />
          <MobileBackHandler />
          <NativeOAuthBridge />
          {children}
        </MaintenanceGuard>
      </body>
    </html>
  );
}