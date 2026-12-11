"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { UserPlus, Loader2, ShieldCheck, Mail, Lock, User, Car, Phone } from "lucide-react";
import { postJSON } from "@/lib/client";

export default function SignupPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    plate: "",
    phone: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await postJSON("/api/auth/signup", form);
      router.push("/carte");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Erreur lors de l'inscription");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[90vh] items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass w-full max-w-md rounded-3xl p-8 shadow-2xl"
      >
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-emerald-400/10 text-emerald-400">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-50">Créer un compte</h1>
          <p className="mt-2 text-slate-400">Rejoignez SmartPark Tizi-Ouzou</p>
        </div>

        <form onSubmit={handleSignup} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                Nom complet
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="h-11 w-full rounded-xl border border-white/10 bg-white/5 pl-9 pr-3 text-[13px] text-slate-100 outline-none focus:border-emerald-400/40"
                  placeholder="Lylia H."
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                Plaque (DZ)
              </label>
              <div className="relative">
                <Car className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  required
                  value={form.plate}
                  onChange={(e) => setForm({ ...form, plate: e.target.value })}
                  className="num-tick h-11 w-full rounded-xl border border-white/10 bg-white/5 pl-9 pr-3 text-[13px] text-slate-100 outline-none focus:border-emerald-400/40"
                  placeholder="11426-116-15"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-slate-500">
              Adresse Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="h-11 w-full rounded-xl border border-white/10 bg-white/5 pl-10 pr-4 text-[13px] text-slate-100 outline-none focus:border-emerald-400/40"
                placeholder="nom@exemple.com"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-slate-500">
              Téléphone
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="num-tick h-11 w-full rounded-xl border border-white/10 bg-white/5 pl-10 pr-4 text-[13px] text-slate-100 outline-none focus:border-emerald-400/40"
                placeholder="0550..."
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-slate-500">
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="h-11 w-full rounded-xl border border-white/10 bg-white/5 pl-10 pr-4 text-[13px] text-slate-100 outline-none focus:border-emerald-400/40"
                placeholder="••••••••"
              />
            </div>
          </div>

          {error && (
            <p className="text-center text-[12px] font-medium text-rose-400">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 font-display text-sm font-bold text-slate-950 transition-transform hover:scale-[1.02] disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <UserPlus className="h-5 w-5" />}
            S'inscrire
          </button>
        </form>

        <p className="mt-6 text-center text-[13px] text-slate-500">
          Déjà un compte ?{" "}
          <Link href="/login" className="font-bold text-emerald-400 hover:underline">
            Se connecter
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
