import type { Metadata, Viewport } from "next";
import { PT_Sans, PT_Serif } from "next/font/google";
import { Suspense } from "react";
import { FlashMessages } from "@/components/flash-messages";
import { Navbar } from "@/components/navbar";
import { FLASH_COOKIE, readFlash } from "@/lib/flash";
import { getCurrentUser } from "@/lib/session";
import { logout } from "./users/actions";
import "@/styles/application.scss";

const ptSans = PT_Sans({ weight: "400", subsets: ["latin"], variable: "--font-pt-sans" });
const ptSerif = PT_Serif({ weight: "400", subsets: ["latin"], variable: "--font-pt-serif" });

export const metadata: Metadata = {
  title: { default: "Contra", template: "%s | Contra" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [user, flash] = await Promise.all([getCurrentUser(), readFlash()]);
  return (
    <html lang="en" className={`${ptSans.variable} ${ptSerif.variable}`}>
      <body>
        <Navbar user={user && { id: user.id, name: user.name }} logout={logout} />
        <Suspense>
          <FlashMessages cookieName={FLASH_COOKIE} initial={flash} />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
