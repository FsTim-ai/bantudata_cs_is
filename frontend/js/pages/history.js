import { ApiError, api } from "../api.js";
import { fromPayload } from "../form.js";
import { h, replace } from "../dom.js";
import { icon } from "../icons.js";
import { navigate } from "../router.js";
import { savedCases, storeSavedCases, update } from "../store.js";
import { confirmDialog, emptyState, link, notice, page, skeleton, toast } from "../ui.js";

const longDate = (iso) => new Date(iso).toLocaleDateString("id-ID", { dateStyle: "long" });

export default function history() {
  const errorHost = h("div");
  const progressHost = h("div");
  const listHost = h("div");
  let working = false;

  function setWorking(value) {
    working = value;
    replace(progressHost, value && skeleton(1));
    for (const button of listHost.querySelectorAll("button")) button.disabled = value;
  }

  async function open(saved) {
    setWorking(true);
    replace(errorHost);
    try {
      const { case: payload } = await api.readCase(saved.case_id, saved.access_token);
      const result = await api.analyze(payload);
      update({ values: fromPayload(payload), result, simulation: false });
      navigate("/hasil");
    } catch (error) {
      replace(errorHost, notice("error", error.message));
      setWorking(false);
    }
  }

  async function remove(saved) {
    setWorking(true);
    replace(errorHost);
    try {
      try {
        await api.deleteCase(saved.case_id, saved.access_token);
      } catch (error) {
        // Sudah hilang di server: tinggal kunci lokalnya yang dihapus.
        if (!(error instanceof ApiError && error.status === 404)) throw error;
      }
      storeSavedCases(savedCases().filter((c) => c.case_id !== saved.case_id));
      toast("Pemeriksaan dihapus permanen.");
      draw();
    } catch (error) {
      replace(errorHost, notice("error", error.message));
    }
    setWorking(false);
  }

  function draw() {
    const cases = savedCases();
    if (cases.length === 0) {
      return replace(
        listHost,
        emptyState(
          "Belum ada yang disimpan",
          "Setelah melihat hasil, Anda bisa memilih untuk menyimpannya.",
          link("/mulai", { class: "btn btn-primary" }, "Mulai Pemeriksaan"),
        ),
      );
    }
    replace(
      listHost,
      h(
        "ul",
        { style: { display: "grid", gap: "0.75rem" } },
        ...cases.map((saved) =>
          h(
            "li",
            { class: "card" },
            h("p", { class: "bold", style: { fontWeight: 800 } }, saved.case_reference),
            h("p", { class: "small muted" }, `Terhapus otomatis ${longDate(saved.expires_at)}`),
            h(
              "div",
              { class: "mt-3", style: { display: "flex", gap: "0.5rem" } },
              h("button", { type: "button", class: "btn btn-secondary", style: { flex: 1 }, onClick: () => !working && open(saved) }, icon("folderOpen", 18), "Buka"),
              h(
                "button",
                {
                  type: "button",
                  class: "btn btn-quiet text-danger",
                  onClick: () =>
                    confirmDialog({
                      title: "Hapus pemeriksaan ini?",
                      message: `${saved.case_reference} akan dihapus permanen dari server dan tidak bisa dikembalikan.`,
                      confirmLabel: "Hapus permanen",
                      danger: true,
                      onConfirm: () => remove(saved),
                    }),
                },
                icon("trash", 18),
                "Hapus",
              ),
            ),
          ),
        ),
      ),
    );
  }

  draw();
  return page(
    { title: "Riwayat pemeriksaan", intro: "Hanya yang Anda pilih untuk disimpan di peramban ini.", back: { to: "/bantuan", label: "Bantuan" } },
    errorHost,
    progressHost,
    listHost,
  );
}
