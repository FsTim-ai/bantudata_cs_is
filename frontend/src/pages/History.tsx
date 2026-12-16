import { useMutation } from "@tanstack/react-query";
import { FolderOpen, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Confirm, useToast } from "../components/overlay";
import { EmptyState, Notice, Page, Skeleton } from "../components/ui";
import { api, ApiError } from "../lib/api";
import { savedCases, storeSavedCases, useCase } from "../lib/case";
import { fromPayload } from "../lib/form";
import type { CaseCreated } from "../lib/types";

export default function History() {
  const navigate = useNavigate();
  const toast = useToast();
  const { update } = useCase();
  const [cases, setCases] = useState(savedCases);
  const [target, setTarget] = useState<CaseCreated | null>(null);

  const forget = (id: string) => {
    const next = savedCases().filter((c) => c.case_id !== id);
    storeSavedCases(next);
    setCases(next);
  };

  const open = useMutation({
    mutationFn: async (saved: CaseCreated) => {
      const { case: payload } = await api.readCase(saved.case_id, saved.access_token);
      return { payload, result: await api.analyze(payload) };
    },
    onSuccess: ({ payload, result }) => {
      update({ values: fromPayload(payload), result, simulation: false });
      navigate("/hasil");
    },
  });

  const remove = useMutation({
    mutationFn: async (saved: CaseCreated) => {
      try {
        await api.deleteCase(saved.case_id, saved.access_token);
      } catch (error) {
        // Already gone on the server: only the local key is left to remove.
        if (!(error instanceof ApiError && error.status === 404)) throw error;
      }
    },
    onSuccess: (_, saved) => {
      forget(saved.case_id);
      toast("Pemeriksaan dihapus permanen.");
    },
  });

  const error = open.error ?? remove.error;

  return (
    <Page title="Riwayat pemeriksaan" intro="Hanya yang Anda pilih untuk disimpan di peramban ini." back={{ to: "/bantuan", label: "Bantuan" }}>
      {error && <Notice tone="error">{error.message}</Notice>}
      {open.isPending && <Skeleton rows={1} />}
      {cases.length === 0 ? (
        <EmptyState
          title="Belum ada yang disimpan"
          action={
            <Link className="btn-primary" to="/mulai">
              Mulai Pemeriksaan
            </Link>
          }
        >
          Setelah melihat hasil, Anda bisa memilih untuk menyimpannya.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {cases.map((c) => (
            <li key={c.case_id} className="card">
              <p className="font-extrabold">{c.case_reference}</p>
              <p className="text-sm text-muted">
                Terhapus otomatis {new Date(c.expires_at).toLocaleDateString("id-ID", { dateStyle: "long" })}
              </p>
              <div className="mt-3 flex gap-2">
                <button type="button" className="btn-secondary flex-1" disabled={open.isPending} onClick={() => open.mutate(c)}>
                  <FolderOpen aria-hidden="true" size={18} />
                  Buka
                </button>
                <button type="button" className="btn-quiet !text-danger-ink" disabled={remove.isPending} onClick={() => setTarget(c)}>
                  <Trash2 aria-hidden="true" size={18} />
                  Hapus
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Confirm
        open={target !== null}
        title="Hapus pemeriksaan ini?"
        message={`${target?.case_reference} akan dihapus permanen dari server dan tidak bisa dikembalikan.`}
        confirmLabel="Hapus permanen"
        danger
        onConfirm={() => target && remove.mutate(target)}
        onClose={() => setTarget(null)}
      />
    </Page>
  );
}
