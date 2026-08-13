import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/(auth)/actions";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Cursos Online",
  description: "Marketplace de cursos online",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <nav>
          <Link href="/catalog">Catálogo</Link>
          {user ? (
            <>
              {" · "}
              <Link href="/my-courses">Mis cursos</Link>
              {" · "}
              <Link href="/instructor/courses">Mis cursos (instructor)</Link>
              {" · "}
              <form action={logout} style={{ display: "inline" }}>
                <button type="submit">Salir</button>
              </form>
            </>
          ) : (
            <>
              {" · "}
              <Link href="/login">Iniciar sesión</Link>
              {" · "}
              <Link href="/signup">Registrarme</Link>
            </>
          )}
        </nav>
        {children}
      </body>
    </html>
  );
}
