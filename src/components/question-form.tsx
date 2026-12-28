"use client";

import { useState } from "react";
import { QuestionImage } from "@/components/question";
import { Dialog, Field, Notice } from "@/components/ui";
import { api } from "@/lib/api";
import { LETTERS } from "@/lib/format";
import type { Bank, Option, Question } from "@/lib/types";
import { useAction } from "@/lib/use-action";

function ImagePicker({
  label,
  value,
  onChange,
  onError,
}: {
  label: string;
  value: string | null;
  onChange: (url: string | null) => void;
  onError: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", file);
      onChange((await api<{ url: string }>("/admin/images", { form })).url);
    } catch (error) {
      onError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-1">
      {value && (
        <div className="my-2 max-w-60">
          <QuestionImage src={value} alt={label} />
        </div>
      )}
      <div className="flex gap-5 text-sm">
        <label className="link flex min-h-11 items-center has-focus-visible:outline-2">
          {busy ? "Mengunggah…" : value ? "Ganti gambar" : "Tambah gambar"}
          <input type="file" aria-label={label} accept="image/png,image/jpeg,image/gif,image/webp" className="sr-only" disabled={busy} onChange={upload} />
        </label>
        {value && (
          <button type="button" className="min-h-11 font-semibold text-danger" onClick={() => onChange(null)}>
            Hapus gambar
          </button>
        )}
      </div>
    </div>
  );
}

const emptyOptions = (isTkp: boolean): Option[] =>
  LETTERS.map(() => ({ text: "", image: null, ...(isTkp ? { points: undefined } : {}) }));

export function QuestionForm({
  bank,
  question,
  onClose,
  onSaved,
}: {
  bank: Bank;
  question?: Question;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isTkp = bank.kind === "TKP";
  const [topic, setTopic] = useState(question?.topic ?? "");
  const [text, setText] = useState(question?.text ?? "");
  const [image, setImage] = useState(question?.image ?? null);
  const [options, setOptions] = useState<Option[]>(question?.options ?? emptyOptions(isTkp));
  const [answer, setAnswer] = useState<number | null>(question?.answer ?? null);
  const [explanation, setExplanation] = useState(question?.explanation ?? "");
  const { busy, error, setError, run } = useAction();

  const patch = (i: number, change: Partial<Option>) =>
    setOptions((list) => list.map((o, j) => (j === i ? { ...o, ...change } : o)));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    run(async () => {
      const json = { topic, text, image, options, answer, explanation };
      if (question) await api(`/admin/questions/${question.id}`, { method: "PUT", json });
      else await api(`/admin/banks/${bank.id}/questions`, { json });
      onSaved();
    });
  }

  return (
    <Dialog wide title={question ? "Ubah soal" : "Tambah soal"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-6">
        <Field label="Materi (opsional)">
          {(id) => <input id={id} className="input" maxLength={200} value={topic} onChange={(e) => setTopic(e.target.value)} />}
        </Field>
        <div>
          <Field label="Soal">
            {(id) => <textarea id={id} className="input" rows={4} value={text} onChange={(e) => setText(e.target.value)} />}
          </Field>
          <ImagePicker label="Gambar soal" value={image} onChange={setImage} onError={setError} />
        </div>

        <fieldset>
          <legend className="font-semibold">Opsi jawaban</legend>
          <p className="mb-3 text-sm text-muted">
            {isTkp ? "Beri poin 1 sampai 5, masing-masing sekali. 5 untuk yang paling tepat." : "Pilih bulatan di samping opsi yang menjadi kunci."}
          </p>
          <div className="space-y-3">
            {options.map((option, i) => (
              <div key={i} className="flex items-start gap-3">
                {isTkp ? (
                  <span className="grid h-11 w-6 place-items-center font-bold">{LETTERS[i]}</span>
                ) : (
                  <label className="flex h-11 items-center gap-2 font-bold">
                    <input type="radio" name="answer" required className="size-5 accent-brand" checked={answer === i} onChange={() => setAnswer(i)} />
                    <span className="sr-only">Jadikan kunci opsi </span>
                    {LETTERS[i]}
                  </label>
                )}
                <div className="min-w-0 flex-1">
                  <textarea aria-label={`Teks opsi ${LETTERS[i]}`} className="input block" rows={1} value={option.text} onChange={(e) => patch(i, { text: e.target.value })} />
                  <ImagePicker label={`Gambar opsi ${LETTERS[i]}`} value={option.image} onChange={(url) => patch(i, { image: url })} onError={setError} />
                </div>
                {isTkp && (
                  <select aria-label={`Poin opsi ${LETTERS[i]}`} className="input w-24" required value={option.points ?? ""} onChange={(e) => patch(i, { points: Number(e.target.value) })}>
                    <option value="" disabled>
                      Poin
                    </option>
                    {[1, 2, 3, 4, 5].map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
          {!isTkp && (
            <button
              type="button"
              className="link min-h-11 text-sm"
              onClick={() => {
                if (options.length === 5) {
                  setOptions(options.slice(0, 4));
                  if (answer === 4) setAnswer(null);
                } else setOptions([...options, { text: "", image: null }]);
              }}
            >
              {options.length === 5 ? "Hapus opsi E" : "Tambah opsi E"}
            </button>
          )}
        </fieldset>

        <Field label="Pembahasan">
          {(id) => <textarea id={id} className="input" rows={4} value={explanation} onChange={(e) => setExplanation(e.target.value)} />}
        </Field>
        {error && <Notice tone="error">{error}</Notice>}
        <button className="btn btn-primary w-full" disabled={busy}>
          Simpan soal
        </button>
      </form>
    </Dialog>
  );
}
