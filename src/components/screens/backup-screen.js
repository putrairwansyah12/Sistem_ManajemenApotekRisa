import { useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Database, Download, FileJson } from "lucide-react";
import { itemVariants } from "../motion-presets";

export function BackupScreen({
  busy,
  downloadBackup,
  restoreBackup,
  setBackupFile,
  restoreConfirmation,
  setRestoreConfirmation,
  backupFile,
}) {
  const [dropActive, setDropActive] = useState(false);
  const [fileError, setFileError] = useState("");
  const maxFileSize = 25 * 1024 * 1024;

  function selectBackupFile(file) {
    setBackupFile(file);
    setRestoreConfirmation("");
    if (!file) return;

    if (file.type !== "application/json" && !file.name.toLowerCase().endsWith(".json")) {
      setBackupFile(null);
      setFileError("File harus berformat JSON. Pilih file backup dengan ekstensi .json.");
      return;
    }

    setFileError(file.size > maxFileSize ? "File melebihi batas 25 MB. Pilih file yang lebih kecil." : "");
  }

  function handlePaste(event) {
    const file = event.clipboardData.files?.[0];
    event.preventDefault();
    if (!file) {
      setFileError("File tidak tersedia dari clipboard. Seret file ke sini atau gunakan tombol Pilih file.");
      return;
    }
    selectBackupFile(file);
  }

  return (
    <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-2 lg:gap-6">
      <motion.div
        variants={itemVariants}
        className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6"
      >
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-[#5936A8]">
            <Database size={21} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#5936A8]">1 · Cadangkan</span>
            <h2 className="mt-1 text-base font-bold text-slate-900">Unduh backup database</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Simpan salinan data produk, batch, transaksi, riwayat harga, dan akun pengguna dalam satu file JSON.
            </p>
          </div>
        </div>
        <div className="mt-6 flex flex-1 flex-col justify-end">
          <div className="mb-4 flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
            <FileJson size={19} className="shrink-0 text-slate-500" />
            <p className="text-xs leading-5 text-slate-600">
              Simpan file di lokasi aman agar mudah ditemukan saat dibutuhkan.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={downloadBackup}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5936A8] px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#472985] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Download size={17} />
            <span>{busy ? "Menyiapkan backup..." : "Unduh file backup"}</span>
          </button>
        </div>
      </motion.div>

      <motion.div
        variants={itemVariants}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6"
      >
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <AlertTriangle size={21} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600">2 · Pulihkan</span>
            <h2 className="mt-1 text-base font-bold text-slate-900">Pulihkan dari backup</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Pilih file backup JSON yang ingin dipulihkan ke sistem.
            </p>
          </div>
        </div>
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-amber-900">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
          <p className="text-xs leading-5">
            Pemulihan akan <strong>mengganti seluruh data saat ini</strong>. Pastikan file yang dipilih benar dan terbaru.
          </p>
        </div>
        <form onSubmit={restoreBackup} className="mt-5 space-y-4">
          <label
            htmlFor="backup-restore-file"
            tabIndex={0}
            onDragEnter={(event) => {
              event.preventDefault();
              setDropActive(true);
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setDropActive(true);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setDropActive(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDropActive(false);
              selectBackupFile(event.dataTransfer.files?.[0] || null);
            }}
            onPaste={handlePaste}
            className={`flex min-h-[76px] cursor-pointer items-center gap-3 rounded-xl border border-dashed px-4 py-3 transition-colors focus:outline-none focus:ring-2 focus:ring-purple-100 ${
              dropActive
                ? "border-[#5936A8] bg-purple-50 ring-2 ring-purple-100"
                : "border-slate-300 bg-slate-50 hover:border-[#8B6AD9] hover:bg-purple-50/50 focus:border-[#5936A8]"
            }`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-[#5936A8]">
              <FileJson size={19} />
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block truncate text-xs font-semibold ${backupFile ? "text-slate-800" : "text-slate-600"}`}>
                {backupFile?.name || "Pilih file backup (.json)"}
              </span>
              <span className="mt-1 block text-[11px] text-slate-500">
                {backupFile
                  ? `${(backupFile.size / (1024 * 1024)).toFixed(2)} MB · Maksimal 25 MB`
                  : "JSON · Maks. 25 MB · Tempel atau seret file ke sini"}
              </span>
            </span>
            <span className="shrink-0 rounded-lg bg-white px-3 py-2 text-[11px] font-semibold text-[#5936A8] shadow-sm">
              {backupFile ? "Ganti file" : "Pilih file"}
            </span>
            <input
              id="backup-restore-file"
              type="file"
              accept=".json,application/json"
              onChange={(event) => {
                selectBackupFile(event.target.files?.[0] || null);
                event.currentTarget.value = "";
              }}
              className="sr-only"
            />
          </label>
          {fileError && (
            <p className="text-xs font-medium text-rose-600" role="alert">
              {fileError}
            </p>
          )}
          <div>
            <label htmlFor="restore-confirmation" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Ketik <span className="font-bold text-rose-600">RESTORE</span> untuk konfirmasi
            </label>
            <input
              id="restore-confirmation"
              name="restoreConfirmation"
              value={restoreConfirmation}
              onChange={(event) => setRestoreConfirmation(event.target.value)}
              placeholder="Ketik RESTORE"
              autoComplete="off"
              spellCheck="false"
              required
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-800 transition-all placeholder:text-slate-400 focus:border-[#5936A8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/10"
            />
          </div>
          <button
            type="submit"
            disabled={busy || restoreConfirmation !== "RESTORE" || !backupFile || backupFile.size > maxFileSize}
            className="w-full rounded-xl bg-rose-600 px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
          >
            {busy
              ? "Memulihkan database..."
              : !backupFile
                ? "Pilih file backup terlebih dahulu"
                : restoreConfirmation !== "RESTORE"
                  ? "Ketik RESTORE untuk melanjutkan"
                  : "Pulihkan database"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
