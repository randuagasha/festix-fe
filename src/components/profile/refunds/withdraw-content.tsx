"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeft,
  Banknote,
  Building2,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Info,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogPopup,
  DialogClose,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  fetchCustomerRefunds,
  getSimulatedWithdrawals,
  calculateRefundBalance,
  saveSimulatedWithdrawal,
} from "@/lib/refund-api";
import type { CustomerRefund, SimulatedWithdrawal } from "@/lib/refund-types";

const BANKS = [
  { id: "bca", name: "Bank Central Asia (BCA)" },
  { id: "mandiri", name: "Bank Mandiri" },
  { id: "bri", name: "Bank Rakyat Indonesia (BRI)" },
  { id: "bni", name: "Bank Negara Indonesia (BNI)" },
  { id: "cimb", name: "CIMB Niaga" },
  { id: "permata", name: "Bank Permata" },
];

const EWALLETS = [
  { id: "gopay", name: "GoPay" },
  { id: "ovo", name: "OVO" },
  { id: "dana", name: "DANA" },
  { id: "shopeepay", name: "ShopeePay" },
];

function formatIDR(amount: number | string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num) || num === 0) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function WithdrawContent() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [userId, setUserId] = useState<string>("user");
  const [refunds, setRefunds] = useState<CustomerRefund[]>([]);
  const [withdrawals, setWithdrawals] = useState<SimulatedWithdrawal[]>([]);

  // Form states
  const [channelType, setChannelType] = useState<"BANK" | "E_WALLET">("BANK");
  const [selectedDestination, setSelectedDestination] = useState<string>("Bank Central Asia (BCA)");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState<string>("");

  // Confirmation modal & Success state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [successResult, setSuccessResult] = useState<SimulatedWithdrawal | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetchCustomerRefunds({ page: 1, limit: 100 });
        setRefunds(res.data);
        if (res.data.length > 0) {
          const uId = res.data[0].requestedById || res.data[0].userId || "user";
          setUserId(uId);
          const w = getSimulatedWithdrawals(uId);
          setWithdrawals(w);
        } else {
          const w = getSimulatedWithdrawals("user");
          setWithdrawals(w);
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const balance = calculateRefundBalance(refunds, withdrawals);
  const numericAmount = parseFloat(withdrawAmount) || 0;

  const handleSelectChannel = (type: "BANK" | "E_WALLET") => {
    setChannelType(type);
    if (type === "BANK") {
      setSelectedDestination(BANKS[0].name);
    } else {
      setSelectedDestination(EWALLETS[0].name);
    }
  };

  const handleSetPercentage = (percent: number) => {
    const amt = Math.floor((balance.availableBalance * percent) / 100);
    setWithdrawAmount(amt.toString());
  };

  const handleOpenConfirm = () => {
    if (!accountNumber.trim()) {
      toast.error(
        channelType === "BANK"
          ? "Nomor rekening wajib diisi."
          : "Nomor telepon e-wallet wajib diisi."
      );
      return;
    }
    if (!accountHolder.trim()) {
      toast.error("Nama pemilik rekening/akun wajib diisi.");
      return;
    }
    if (numericAmount <= 0) {
      toast.error("Nominal penarikan harus lebih dari Rp 0.");
      return;
    }
    if (numericAmount < 10000) {
      toast.error("Minimal penarikan adalah Rp 10.000.");
      return;
    }
    if (numericAmount > balance.availableBalance) {
      toast.error("Nominal penarikan melebihi saldo tersedia.");
      return;
    }

    setConfirmOpen(true);
  };

  const handleExecuteWithdrawal = () => {
    setSubmitting(true);
    setTimeout(() => {
      try {
        const item = saveSimulatedWithdrawal(userId, {
          amount: numericAmount,
          destinationType: channelType,
          destinationName: selectedDestination,
          accountNumber: accountNumber.trim(),
          accountHolderName: accountHolder.trim(),
          accountHolder: accountHolder.trim(),
        });

        const updatedWithdrawals = [item, ...withdrawals];
        setWithdrawals(updatedWithdrawals);
        setSuccessResult(item);
        setConfirmOpen(false);
        toast.success("Penarikan dana berhasil diproses (Simulasi)!");
      } catch (err: any) {
        toast.error(err.message || "Gagal memproses penarikan.");
      } finally {
        setSubmitting(false);
      }
    }, 600);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center font-sans">
        <Loader2 className="size-8 animate-spin text-primary mb-3" />
        <p className="text-sm text-muted-foreground">Menyiapkan data penarikan saldo...</p>
      </div>
    );
  }

  // Success view
  if (successResult) {
    return (
      <div className="container mx-auto max-w-xl px-4 py-12 font-sans">
        <div className="overflow-hidden rounded-3xl border bg-card p-6 sm:p-8 text-center shadow-lg">
          <div className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-5">
            <CheckCircle2 className="size-8" />
          </div>

          <h2 className="font-heading text-2xl font-bold text-foreground">
            Penarikan Berhasil Disimulasikan!
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Dana telah dicatat ditarik dari Saldo Refund Festix Anda.
          </p>

          <div className="mt-6 rounded-2xl border bg-muted/20 p-5 text-left space-y-3">
            <div className="flex justify-between text-xs py-1">
              <span className="text-muted-foreground">Nomor Referensi</span>
              <span className="font-mono font-semibold">{successResult.id}</span>
            </div>
            <div className="flex justify-between text-xs py-1">
              <span className="text-muted-foreground">Tujuan Transfer</span>
              <span className="font-semibold">{successResult.destinationName}</span>
            </div>
            <div className="flex justify-between text-xs py-1">
              <span className="text-muted-foreground">Nomor Akun / Rekening</span>
              <span className="font-mono font-medium">{successResult.accountNumber}</span>
            </div>
            <div className="flex justify-between text-xs py-1">
              <span className="text-muted-foreground">Nama Penerima</span>
              <span className="font-semibold">{successResult.accountHolderName || successResult.accountHolder}</span>
            </div>
            <div className="border-t pt-3 flex justify-between items-baseline">
              <span className="font-semibold text-sm">Nominal Ditarik</span>
              <span className="font-heading text-lg font-bold text-primary">
                {formatIDR(successResult.amount)}
              </span>
            </div>
          </div>

          {/* Simulation disclaimer badge */}
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300 text-left flex items-start gap-2">
            <Info className="size-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <span>
              Pencairan ini merupakan <strong>simulasi frontend</strong> sesuai spesifikasi platform Festix. Tidak ada pemindahan dana nyata antar bank.
            </span>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row items-center gap-3">
            <Link
              href="/profile/refunds"
              className="flex w-full items-center justify-center rounded-2xl bg-primary py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
            >
              Kembali ke Pusat Refund
            </Link>
            {balance.availableBalance - successResult.amount > 0 && (
              <Button
                variant="outline"
                onClick={() => {
                  setSuccessResult(null);
                  setWithdrawAmount("");
                  setAccountNumber("");
                  setAccountHolder("");
                }}
                className="w-full rounded-2xl"
              >
                Tarik Saldo Lagi
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-16 pt-8 font-sans">
      <div className="container mx-auto max-w-2xl px-4 sm:px-6">
        {/* Navigation */}
        <div className="mb-6">
          <Link
            href="/profile/refunds"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            <span>Kembali ke Pusat Refund</span>
          </Link>
        </div>

        {/* Page Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <ArrowDownLeft className="size-5" />
            </div>
            <div>
              <h1 className="font-heading text-2xl font-bold tracking-tight">
                Tarik Saldo Refund
              </h1>
              <p className="mt-0.5 font-sans text-xs text-muted-foreground">
                Cairkan saldo refund tiket Anda ke rekening bank atau dompet digital (Simulasi).
              </p>
            </div>
          </div>
        </div>

        {/* Available Balance Box */}
        <div className="mb-6 rounded-3xl border bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Saldo Tersedia untuk Ditarik
            </span>
            <Wallet className="size-4 text-primary" />
          </div>
          <div className="mt-2 font-heading text-3xl font-extrabold text-foreground">
            {formatIDR(balance.availableBalance)}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Minimal penarikan Rp 10.000 • Tanpa biaya admin transfer
          </p>
        </div>

        {balance.availableBalance <= 0 ? (
          <div className="rounded-3xl border border-dashed p-8 text-center">
            <AlertCircle className="size-8 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-heading text-base font-bold">Saldo Tersedia Kosong</h3>
            <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
              Anda tidak memiliki saldo refund yang dapat ditarik saat ini. Saldo akan otomatis bertambah ketika pengajuan refund Anda disetujui.
            </p>
            <div className="mt-5">
              <Link
                href="/profile/refunds"
                className="inline-flex items-center justify-center rounded-2xl border border-border px-5 py-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
              >
                Kembali ke Riwayat Refund
              </Link>
            </div>
          </div>
        ) : (
          /* Form Area */
          <div className="space-y-6 rounded-3xl border bg-card p-6 shadow-sm">
            {/* Method selection: Bank vs E-Wallet */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                Pilih Tipe Tujuan
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectChannel("BANK")}
                  className={`flex items-center justify-center gap-2.5 rounded-2xl border p-3.5 text-xs font-semibold transition-all ${
                    channelType === "BANK"
                      ? "border-primary bg-primary/10 text-primary shadow-sm"
                      : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <Building2 className="size-4" />
                  <span>Transfer Bank</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectChannel("E_WALLET")}
                  className={`flex items-center justify-center gap-2.5 rounded-2xl border p-3.5 text-xs font-semibold transition-all ${
                    channelType === "E_WALLET"
                      ? "border-primary bg-primary/10 text-primary shadow-sm"
                      : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <Smartphone className="size-4" />
                  <span>E-Wallet</span>
                </button>
              </div>
            </div>

            {/* Destination Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                {channelType === "BANK" ? "Nama Bank" : "Penyedia E-Wallet"}
              </label>
              <select
                value={selectedDestination}
                onChange={(e) => setSelectedDestination(e.target.value)}
                className="w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {(channelType === "BANK" ? BANKS : EWALLETS).map((item) => (
                  <option key={item.id} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Account Number */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                {channelType === "BANK" ? "Nomor Rekening" : "Nomor HP / Akun E-Wallet"}
              </label>
              <Input
                type="text"
                placeholder={channelType === "BANK" ? "Contoh: 8820123456" : "Contoh: 08123456789"}
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                className="rounded-2xl"
              />
            </div>

            {/* Account Holder Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                Nama Pemilik Rekening / Akun
              </label>
              <Input
                type="text"
                placeholder="Nama lengkap sesuai buku tabungan atau akun e-wallet"
                value={accountHolder}
                onChange={(e) => setAccountHolder(e.target.value)}
                className="rounded-2xl"
              />
            </div>

            {/* Amount input */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Nominal Penarikan (IDR)
                </label>
                <span className="text-xs text-muted-foreground">
                  Maks: <span className="font-semibold text-foreground">{formatIDR(balance.availableBalance)}</span>
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">
                  Rp
                </span>
                <Input
                  type="number"
                  placeholder="0"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="rounded-2xl pl-12 font-heading text-lg font-bold"
                  min={10000}
                  max={balance.availableBalance}
                />
              </div>

              {/* Quick Percentage Buttons */}
              <div className="mt-3 flex items-center gap-2">
                {[25, 50, 75, 100].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => handleSetPercentage(pct)}
                    className="flex-1 rounded-xl border bg-muted/30 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {pct === 100 ? "Tarik Semua" : `${pct}%`}
                  </button>
                ))}
              </div>
            </div>

            {/* Simulation Disclaimer Banner */}
            <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4 text-xs text-muted-foreground flex items-start gap-3">
              <Info className="size-4 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">Simulasi Penarikan Saldo</p>
                <p className="mt-0.5 leading-relaxed">
                  Fitur ini mensimulasikan pencairan saldo refund langsung ke akun tujuan. Riwayat penarikan disimpan pada perangkat Anda untuk memvalidasi alur pembukuan saldo.
                </p>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              onClick={handleOpenConfirm}
              className="w-full rounded-2xl py-6 font-semibold gap-2 text-sm shadow-md"
            >
              <span>Lanjutkan Penarikan</span>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogPopup className="w-full max-w-md p-6 rounded-3xl border bg-card shadow-2xl">
          <DialogTitle className="font-heading text-lg font-bold">
            Konfirmasi Penarikan Saldo
          </DialogTitle>
          <DialogDescription className="font-sans text-xs text-muted-foreground mt-1">
            Pastikan seluruh rincian tujuan penarikan saldo Anda sudah benar.
          </DialogDescription>

          <div className="mt-5 rounded-2xl border bg-muted/20 p-4 space-y-2.5 text-xs font-sans">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tujuan</span>
              <span className="font-semibold">{selectedDestination}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Nomor Rekening/HP</span>
              <span className="font-mono font-medium">{accountNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Atas Nama</span>
              <span className="font-semibold">{accountHolder}</span>
            </div>
            <div className="border-t pt-2.5 flex justify-between items-baseline">
              <span className="font-semibold text-sm">Nominal</span>
              <span className="font-heading text-base font-bold text-primary">
                {formatIDR(numericAmount)}
              </span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={submitting}
              className="rounded-xl px-4"
            >
              Batal
            </Button>
            <Button
              onClick={handleExecuteWithdrawal}
              disabled={submitting}
              className="rounded-xl px-5 font-semibold gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <span>Konfirmasi & Tarik</span>
              )}
            </Button>
          </div>
        </DialogPopup>
      </Dialog>
    </div>
  );
}
