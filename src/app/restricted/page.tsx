import Link from "next/link";
import { cookies } from "next/headers";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isJwtExpired, parseJwtPayload } from "@/lib/jwt";

type RestrictedPageProps = {
  searchParams: Promise<{ reason?: string }>;
};

const REASON_CONTENT: Record<
  string,
  { badge: string; title: string; description: string }
> = {
  unauthenticated: {
    badge: "Login Diperlukan",
    title: "Kamu Harus Masuk Terlebih Dahulu",
    description:
      "Halaman yang ingin kamu kunjungi memerlukan akun yang sudah masuk. Silakan kembali ke landing page untuk masuk atau mendaftar akun Festix.",
  },
  admin: {
    badge: "Akses Ditolak",
    title: "Halaman Khusus Admin",
    description:
      "Kamu tidak dapat mengunjungi area administrasi karena halaman ini hanya dapat diakses oleh pengguna dengan peran Admin.",
  },
  organizer: {
    badge: "Akses Ditolak",
    title: "Halaman Khusus Organizer",
    description:
      "Kamu belum terdaftar atau belum disetujui sebagai Organizer. Hanya akun Organizer yang sudah disetujui yang dapat mengakses halaman manajemen event.",
  },
  staff: {
    badge: "Akses Ditolak",
    title: "Halaman Khusus Staff",
    description:
      "Kamu tidak memiliki izin untuk mengakses ruang kerja staff karena halaman ini hanya ditujukan bagi petugas operasional yang terdaftar.",
  },
  customer: {
    badge: "Akses Ditolak",
    title: "Halaman Khusus Pelanggan",
    description:
      "Akun Staff hanya digunakan untuk operasional check-in acara dan tidak dapat mengakses halaman pelanggan.",
  },
};

async function getLiveSession(token: string, fallbackRole?: string) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  try {
    const response = await fetch(`${apiUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (response.status === 401 || response.status === 403) {
      return { isLoggedIn: false, role: undefined };
    }

    if (!response.ok) {
      return { isLoggedIn: true, role: fallbackRole };
    }

    const json = await response.json().catch(() => null);
    return {
      isLoggedIn: true,
      role: json?.data?.role ?? fallbackRole,
    };
  } catch {
    return { isLoggedIn: true, role: fallbackRole };
  }
}

export default async function RestrictedPage({
  searchParams,
}: RestrictedPageProps) {
  const { reason } = await searchParams;
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  const payload = token ? parseJwtPayload(token) : null;
  const hasToken = Boolean(token && payload && !isJwtExpired(payload));

  const session =
    hasToken && token
      ? await getLiveSession(token, payload?.role)
      : { isLoggedIn: false, role: undefined };

  const isLoggedIn = session.isLoggedIn;
  const liveRole = session.role;

  const fallbackContent = isLoggedIn
    ? {
        badge: "Akses Dibatasi",
        title: "Kamu Tidak Memiliki Izin",
        description:
          "Akun yang sedang kamu gunakan tidak memiliki izin untuk membuka halaman ini.",
      }
    : REASON_CONTENT.unauthenticated;

  const content = !isLoggedIn
    ? REASON_CONTENT.unauthenticated
    : (reason && REASON_CONTENT[reason]) || fallbackContent;

  const isStaff = isLoggedIn && liveRole === "STAFF";
  const backHref = !isLoggedIn
    ? "/landing-page"
    : isStaff
      ? "/staff/dashboard"
      : "/customers/home";
  const backLabel = !isLoggedIn
    ? "Kembali ke Landing Page"
    : isStaff
      ? "Kembali ke Dashboard Staff"
      : "Kembali ke Beranda";

  return (
    <div className="min-h-svh bg-background flex flex-col">
      <header className="border-b border-border bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center px-6 lg:px-8">
          <Link
            href={backHref}
            className="font-heading text-xl font-bold tracking-tight text-foreground"
          >
            Festix<span className="text-primary">.</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-md rounded-2xl border border-border bg-white p-8 text-center shadow-xs sm:p-10">
          <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600">
            <AlertTriangle className="size-7" />
          </div>

          <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 font-sans text-xs font-semibold text-amber-700 border border-amber-200/80">
            {content.badge}
          </span>

          <h1 className="mt-4 font-heading text-2xl font-bold tracking-tight text-foreground">
            {content.title}
          </h1>

          <p className="mt-3 font-sans text-sm leading-relaxed text-muted-foreground">
            {content.description}
          </p>

          <div className="mt-8">
            <Button
              nativeButton={false}
              render={<Link href={backHref} />}
              size="lg"
              className="w-full bg-primary font-sans text-sm font-semibold text-primary-foreground hover:bg-primary/90 gap-2"
            >
              <ArrowLeft className="size-4" />
              {backLabel}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
