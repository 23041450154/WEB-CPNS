"use client";

import Link from "next/link";
import { SampleQuestion } from "@/components/sample-question";
import { useVisitor } from "@/components/shell";
import { useApi } from "@/lib/api";
import { KIND_NAMES, MATERI } from "@/lib/materi";
import type { PublicInfo } from "@/lib/types";

const KINDS = ["TWK", "TIU", "TKP"] as const;

export default function LandingPage() {
  const me = useVisitor();
  return (
    <div className="space-y-14 sm:space-y-20">
      <section className="grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
        <div className="lg:pt-6">
          <h1 className="max-w-md text-3xl leading-tight font-bold sm:text-4xl">
            Latihan SKD dan SKB sebelum hari ujian
          </h1>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-muted">
            Coba satu soal di halaman ini, baca materinya, lalu masuk untuk mengerjakan tryout dengan batas
            waktu dan passing grade.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={me ? "/beranda" : "/masuk"} className="btn btn-primary">
              {me ? "Buka tryout" : "Masuk untuk tryout"}
            </Link>
            <Link href="/materi" className="btn btn-plain">
              Baca materi
            </Link>
          </div>
          {!me && <p className="mt-4 text-sm text-muted">Belum punya akun? Akun dibuat oleh admin.</p>}
        </div>
        <section aria-labelledby="contoh-soal">
          <h2 id="contoh-soal" className="mb-3 text-lg font-bold">
            Coba jawab satu soal
          </h2>
          <SampleQuestion />
        </section>
      </section>

      <ExamRules />

      <section aria-labelledby="materi">
        <h2 id="materi" className="text-2xl font-bold">
          Materi yang bisa dibaca sekarang
        </h2>
        <p className="mt-2 text-muted">Tanpa akun. Setiap sub-bagian memuat ringkasan, cara mengerjakan, dan contoh.</p>
        <div className="mt-6 grid gap-8 md:grid-cols-3">
          {KINDS.map((kind) => (
            <div key={kind}>
              <h3 className="border-b-2 border-brand pb-2 font-bold">
                {kind} <span className="block text-sm font-normal text-muted">{KIND_NAMES[kind]}</span>
              </h3>
              <ul className="mt-1">
                {MATERI.filter((m) => m.kind === kind).map((m) => (
                  <li key={m.slug}>
                    <Link href={`/materi/${m.slug}`} className="link inline-flex min-h-11 items-center">
                      {m.topic}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function ExamRules() {
  const { data, error, mutate } = useApi<PublicInfo>("/info");
  return (
    <section aria-labelledby="aturan" className="grid gap-6 md:grid-cols-[1fr_1.4fr] md:gap-14">
      <div>
        <h2 id="aturan" className="text-2xl font-bold">
          Aturan tryout SKD
        </h2>
        <p className="mt-2 max-w-sm text-muted">
          Kamu lolos kalau ketiga subtest mencapai passing grade. Waktu terus berjalan walau halaman ditutup.
        </p>
      </div>
      {data ? (
        <table className="w-full self-start text-left tabular-nums">
          <caption className="mb-2 text-left font-semibold">
            {data.skd.twk.count + data.skd.tiu.count + data.skd.tkp.count} soal dalam {data.skd.durationMinutes} menit
          </caption>
          <thead className="text-sm text-muted">
            <tr className="border-b border-line">
              <th scope="col" className="py-2 font-normal">Subtest</th>
              <th scope="col" className="py-2 text-right font-normal">Soal</th>
              <th scope="col" className="py-2 pl-4 text-right font-normal">Passing grade</th>
            </tr>
          </thead>
          <tbody>
            {KINDS.map((kind) => {
              const s = data.skd[kind.toLowerCase() as "twk" | "tiu" | "tkp"];
              return (
                <tr key={kind} className="border-b border-line last:border-0">
                  <th scope="row" className="py-3 font-bold">{kind}</th>
                  <td className="py-3 text-right">{s.count}</td>
                  <td className="py-3 text-right text-lg font-bold">{s.passing}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : error ? (
        <div>
          <p role="alert">Aturan ujian gagal dimuat.</p>
          <button type="button" className="btn btn-plain mt-3" onClick={() => mutate()}>
            Muat ulang
          </button>
        </div>
      ) : (
        <p role="status" className="min-h-56 text-muted">Memuat aturan ujian…</p>
      )}
    </section>
  );
}
