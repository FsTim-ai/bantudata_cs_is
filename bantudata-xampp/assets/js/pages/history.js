import { api, ApiError } from "../api.js";
import { formatDate, h, replace } from "../dom.js";
import { fromPayload } from "../form.js";
import { icon } from "../icons.js";
import { navigate } from "../router.js";
import { savedCases, storeSavedCases, update } from "../state.js";
import { confirmSheet, emptyState, notice, page, skeleton, toast } from "../ui.js";

export function render() {
  const list = h("div");
  const status = h("div");
  let cases = savedCases();
  let busy = false;

  const forget = (id) => {
    cases = savedCases().filter((c) => c.case_id !== id);
    storeSavedCases(cases);
  };

  const fail = (error) => replace(status, notice("error", error.message));

  const open = async (saved) => {
    busy = true;
    draw();
    replace(status, skeleton(1));
    try {
      const { case: payload } = await api.readCase(saved.case_id, saved.access_token);
      const result = await api.analyze(payload);
      update({ values: fromPayload(payload), result, simulation: false });
      navigate("/hasil");
    } catch (error) {
      busy = false;
      replace(status);
      fail(error);
      draw();
    }
  };

  const remove = async (saved) => {
    busy = true;
    draw();
    try {
      try {
        await api.deleteCase(saved.case_id, saved.access_token);
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 404)) throw error;
      }
      forget(saved.case_id);
      replace(status);
      toast("Pemeriksaan dihapus permanen.");
    } catch (error) {
      fail(error);
    }
    busy = false;
    draw();
  };

  function draw() {
    if (cases.length === 0) {
      replace(
        list,
        emptyState(
          "Belum ada yang disimpan",
          "Setelah melihat hasil, Anda bisa memilih untuk menyimpannya.",
          h("a", { class: "btn btn-primary", href: "#/mulai" }, "Mulai Pemeriksaan"),
        ),
      );
      return;
    }
    replace(
      list,
      h(
        "ul",
        { class: "stack", style: "list-style:none" },
        cases.map((saved) =>
          h(
            "li",
            { class: "card" },
            h("p", { class: "bold", style: "font-weight:800" }, saved.case_reference),
            h("p", { class: "small muted" }, `Terhapus otomatis ${formatDate(saved.expires_at)}`),
            h(
              "div",
              { class: "flex mt", style: "gap:0.5rem" },
              h("button", { type: "button", class: "btn btn-secondary btn-grow", disabled: busy, onClick: () => open(saved) }, icon("folderOpen", 18), "Buka"),
              h(
                "button",
                {
                  type: "button",
                  class: "btn btn-quiet text-danger",
                  disabled: busy,
                  onClick: () =>
                    confirmSheet({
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
  return page({
    title: "Riwayat pemeriksaan",
    intro: "Hanya yang Anda pilih untuk disimpan di peramban ini.",
    back: { to: "/bantuan", label: "Bantuan" },
    children: [status, list],
  });
}
