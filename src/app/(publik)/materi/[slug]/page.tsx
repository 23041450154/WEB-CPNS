import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TopicDrill } from "@/components/topic-drill";
import { findMateri, MATERI } from "@/lib/materi";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => MATERI.map(({ slug }) => ({ slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const materi = findMateri((await params).slug);
  return { title: materi && `Materi ${materi.kind}: ${materi.topic}` };
}

export default async function MateriDetailPage({ params }: Props) {
  const materi = findMateri((await params).slug);
  if (!materi) notFound();
  const next = MATERI[MATERI.indexOf(materi) + 1];

  return (
    <article className="max-w-3xl space-y-8">
      <header>
        <Link href="/materi" className="link inline-flex min-h-11 items-center">
          Semua materi
        </Link>
        <h1 className="mt-2 text-3xl font-bold">{materi.topic}</h1>
        <p className="mt-1 text-sm text-muted">
          {materi.kind}
          {materi.kelompok && `, kemampuan ${materi.kelompok.toLowerCase()}`}
        </p>
        <p className="mt-3 text-lg">{materi.ringkas}</p>
      </header>

      {materi.bagian.map(({ judul, isi }) => (
        <section key={judul}>
          <h2 className="mb-2 text-lg font-bold">{judul}</h2>
          <ul className="list-disc space-y-2 pl-5 leading-relaxed marker:text-brand">
            {isi.map((poin) => (
              <li key={poin}>{poin}</li>
            ))}
          </ul>
        </section>
      ))}

      <section className="sheet space-y-3 p-4 sm:p-6">
        <h2 className="text-lg font-bold">Contoh</h2>
        <p className="soal">{materi.contoh.soal}</p>
        <p className="soal rounded-control bg-brand-soft px-4 py-3">{materi.contoh.jawaban}</p>
      </section>

      <TopicDrill kind={materi.kind} topic={materi.topic} />

      {next && (
        <p className="border-t border-line pt-4">
          Materi berikutnya:{" "}
          <Link href={`/materi/${next.slug}`} className="link inline-flex min-h-11 items-center">
            {next.topic}
          </Link>
        </p>
      )}
    </article>
  );
}
