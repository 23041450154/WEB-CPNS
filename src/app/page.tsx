import { Suspense } from "react";
import { BRAND } from "@/lib/brand";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-5xl content-center gap-10 px-4 py-10 sm:px-6 md:grid-cols-[1fr_22rem] md:items-center md:gap-16">
      <div>
        <p className="mb-6 font-bold text-brand">{BRAND}</p>
        <h1 className="max-w-md text-3xl leading-tight font-bold sm:text-4xl">
          Latihan SKD dan SKB sebelum hari ujian
        </h1>
        <p className="mt-4 max-w-md leading-relaxed text-muted">
          Kerjakan tryout dengan batas waktu dan passing grade, atau drilling satu per satu dengan
          pembahasan langsung.
        </p>
      </div>
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
