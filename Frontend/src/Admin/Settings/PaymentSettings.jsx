import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { FiArrowLeft, FiCreditCard, FiSave } from "react-icons/fi";
import api from "../../api";

const EMPTY_PAYMENTS = {
  cashPayments: true,
  upiPayments: true,
  cardPayments: true,
  onlinePayments: true,
  upiId: "",
  paymentTerms: "Payment due on delivery",
};

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[#3B075B]/15 bg-[#FCF9FF] px-3.5 py-2.5 text-sm font-medium text-[#26033D] outline-none transition focus:border-[#D4A017] focus:bg-white focus:ring-4 focus:ring-[#D4A017]/15";
const labelClass =
  "block text-[11px] font-bold uppercase tracking-[0.14em] text-[#563B65]";

export default function PaymentSettings() {
  const [form, setForm] = useState(EMPTY_PAYMENTS);
  const [receiptSettings, setReceiptSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get("/receipt-settings")
      .then(({ data }) => {
        if (!active) return;
        setReceiptSettings(data);
        setForm({
          ...EMPTY_PAYMENTS,
          ...(data.paymentMethods || {}),
        });
      })
      .catch((error) =>
        toast.error(error.response?.data?.message || "Could not load payment settings.")
      )
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const { data } = await api.put("/receipt-settings", {
        ...receiptSettings,
        paymentMethods: form,
      });
      setReceiptSettings(data);
      setForm({ ...EMPTY_PAYMENTS, ...(data.paymentMethods || {}) });
      toast.success("Payment methods saved.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save payment methods.");
    } finally {
      setSaving(false);
    }
  };

  const methods = [
    { name: "cashPayments", label: "Cash on delivery", description: "Accept payment when the order is delivered." },
    { name: "upiPayments", label: "UPI payments", description: "Allow UPI apps and payment QR codes." },
    { name: "cardPayments", label: "Card payments", description: "Accept debit or credit card payments." },
    { name: "onlinePayments", label: "Online payments", description: "Enable other supported online gateways." },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <header className="rounded-2xl border border-[#E2E8E5] bg-gradient-to-r from-[#002F28] via-[#004D40] to-[#0F766E] p-6 text-white">
        <Link to="/admin/settings" className="inline-flex items-center gap-2 text-xs font-bold text-emerald-100/80 hover:text-white">
          <FiArrowLeft /> Back to Settings
        </Link>
        <div className="mt-3 flex items-center gap-3">
          <FiCreditCard size={22} />
          <h1 className="text-2xl font-extrabold">Payment Methods</h1>
        </div>
        <p className="mt-1 text-sm text-emerald-100/85">
          Choose the payment methods available to customers.
        </p>
      </header>

      {loading ? (
        <div className="rounded-2xl border border-[#E2E8E5] bg-white py-20 text-center text-sm font-semibold text-slate-500">
          Loading payment settings...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-[#E2E8E5] bg-white p-5 shadow-sm sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {methods.map((method) => (
              <label
                key={method.name}
                className="flex min-h-20 cursor-pointer items-center justify-between gap-4 rounded-2xl border border-[#3B075B]/12 bg-[#FCF9FF] px-4 py-3"
              >
                <span>
                  <span className="block text-sm font-extrabold text-[#26033D]">{method.label}</span>
                  <span className="mt-1 block text-xs text-[#6B5B78]">{method.description}</span>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(form[method.name])}
                  onChange={(event) => updateField(method.name, event.target.checked)}
                  className="h-5 w-5 shrink-0 accent-[#50066F]"
                />
              </label>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className={labelClass}>UPI ID</span>
              <input
                value={form.upiId}
                onChange={(event) => updateField("upiId", event.target.value)}
                placeholder="store@upi"
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className={labelClass}>Payment terms</span>
              <select
                value={form.paymentTerms}
                onChange={(event) => updateField("paymentTerms", event.target.value)}
                className={inputClass}
              >
                <option>Payment due on delivery</option>
                <option>Pay before dispatch</option>
                <option>Full payment required</option>
              </select>
            </label>
          </div>

          <div className="flex justify-end border-t border-[#E2E8E5] pt-4">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#3B075B] px-5 py-2.5 text-sm font-bold text-[#F8E7C2] disabled:opacity-60"
            >
              <FiSave /> {saving ? "Saving..." : "Save Payment Methods"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
