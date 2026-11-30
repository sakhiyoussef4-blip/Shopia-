"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type CartItem = {
  id: number;
  quantity: number;
};

type Product = {
  id: number;
  name: string;
  price: number;
  stock: number;
};

export default function CheckoutForm() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [orderId, setOrderId] = useState<number | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");

  useEffect(() => {
    async function loadCart() {
      try {
        const saved = localStorage.getItem("shopia-cart");
        const parsed: unknown = saved ? JSON.parse(saved) : [];

        if (!Array.isArray(parsed)) {
          setItems([]);
          return;
        }

        const validItems = parsed.filter(
          (item): item is CartItem =>
            Number.isSafeInteger(item?.id) &&
            item.id > 0 &&
            Number.isSafeInteger(item?.quantity) &&
            item.quantity > 0
        );

        setItems(validItems);

        if (validItems.length === 0) return;

        const response = await fetch(
          "/api/products?ids=" +
            encodeURIComponent(validItems.map((item) => item.id).join(","))
        );

        if (!response.ok) {
          throw new Error("Impossible de charger les produits.");
        }

        const result = await response.json();
        setProducts(result.products ?? []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Erreur de chargement."
        );
      } finally {
        setLoading(false);
      }
    }

    void loadCart();
  }, []);

  const total = products.reduce((sum, product) => {
    const item = items.find((entry) => entry.id === product.id);
    return sum + product.price * (item?.quantity ?? 0);
  }, 0);

  async function submitOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!items.length || products.length !== items.length) {
      setError("Votre panier est vide ou contient des produits indisponibles.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          city,
          address,
          items,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Impossible de confirmer la commande.");
      }

      const whatsappNumber = (
        process.env.NEXT_PUBLIC_SHOPIA_WHATSAPP_NUMBER ?? ""
      ).replace(/\D/g, "");

      const orderLines = items.map((item) => {
        const product = products.find((entry) => entry.id === item.id);
        const productName = product?.name ?? `Produit #${item.id}`;
        const lineTotal = (product?.price ?? 0) * item.quantity;

        return `- ${productName} x ${item.quantity} : ${lineTotal.toLocaleString("fr-FR")} DH`;
      });

      const message = [
        `Nouvelle commande SHOPIA SAKHI #${result.orderId}`,
        "",
        `Client : ${name}`,
        `Téléphone : ${phone}`,
        `Ville : ${city}`,
        `Adresse : ${address}`,
        "",
        "Produits :",
        ...orderLines,
        "",
        `Total : ${Number(result.total ?? total).toLocaleString("fr-FR")} DH`,
        "Paiement : à la livraison",
      ].join("\n");

      if (whatsappNumber) {
        setWhatsappUrl(
          `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
        );
      }

      localStorage.removeItem("shopia-cart");
      setItems([]);
      setOrderId(result.orderId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Une erreur est survenue."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (orderId !== null) {
    return (
      <main className="mx-auto max-w-xl px-5 py-20 text-center">
        <div className="rounded-3xl bg-white p-10 shadow-sm">
          <div className="text-5xl">✓</div>
          <h1 className="mt-5 text-3xl font-extrabold text-green-700">
            Commande confirmée !
          </h1>
          <p className="mt-4 text-slate-600">
            Merci pour votre confiance. Votre commande a bien été enregistrée.
          </p>
          <p className="mt-5 rounded-xl bg-slate-100 p-4 font-bold">
            Numéro de commande : #{orderId}
          </p>

          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-block w-full rounded-xl bg-green-600 px-7 py-3 font-bold text-white hover:bg-green-700"
            >
              Envoyer la commande au magasin sur WhatsApp
            </a>
          ) : (
            <p className="mt-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              WhatsApp n'est pas encore configuré pour cette boutique.
            </p>
          )}

          <Link
            href="/"
            className="mt-7 inline-block rounded-xl bg-indigo-600 px-7 py-3 font-bold text-white"
          >
            Retour à la boutique
          </Link>
        </div>
      </main>
    );
  }

  if (loading) {
    return <main className="p-12 text-center">Chargement du panier...</main>;
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-800">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="font-bold text-indigo-700">
          ← Retour à la boutique
        </Link>

        <h1 className="mb-8 mt-5 text-3xl font-extrabold">
          Finaliser ma commande
        </h1>

        <div className="grid gap-8 lg:grid-cols-5">
          <form
            onSubmit={submitOrder}
            className="space-y-5 rounded-2xl bg-white p-6 shadow-sm lg:col-span-3"
          >
            <h2 className="text-xl font-bold">Informations du client</h2>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold">Nom complet</span>
              <input
                required
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border p-3 outline-none focus:border-indigo-500"
                placeholder="Votre nom complet"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold">Téléphone</span>
              <input
                required
                type="tel"
                maxLength={20}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border p-3 outline-none focus:border-indigo-500"
                placeholder="06XXXXXXXX"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold">Ville</span>
              <input
                required
                minLength={2}
                maxLength={100}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border p-3 outline-none focus:border-indigo-500"
                placeholder="Votre ville"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold">Adresse détaillée</span>
              <textarea
                required
                minLength={5}
                maxLength={500}
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border p-3 outline-none focus:border-indigo-500"
                placeholder="Quartier, rue, numéro..."
              />
            </label>

            <div className="rounded-xl bg-indigo-50 p-4">
              <p className="font-bold text-indigo-900">
                Paiement à la livraison (COD)
              </p>
              <p className="mt-1 text-sm text-indigo-800">
                Vous payez votre commande à sa réception.
              </p>
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || items.length === 0}
              className="w-full rounded-xl bg-indigo-600 px-5 py-4 font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? "Enregistrement..." : "Confirmer ma commande"}
            </button>
          </form>

          <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm lg:col-span-2">
            <h2 className="mb-5 text-xl font-bold">Résumé de la commande</h2>

            {items.length === 0 ? (
              <p className="text-slate-500">Votre panier est vide.</p>
            ) : (
              <div className="space-y-4">
                {items.map((item) => {
                  const product = products.find((p) => p.id === item.id);

                  return (
                    <div key={item.id} className="flex justify-between gap-3 border-b pb-3">
                      <span>
                        {product?.name ?? "Produit"} × {item.quantity}
                      </span>
                      <strong>
                        {product
                          ? (product.price * item.quantity).toLocaleString("fr-FR") + " DH"
                          : "—"}
                      </strong>
                    </div>
                  );
                })}
                <div className="flex justify-between pt-3 text-lg font-extrabold">
                  <span>Total</span>
                  <span>{total.toLocaleString("fr-FR")} DH</span>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
