"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

// ⚙️ Remplace par ton numéro WhatsApp spécial (format international sans '+', ex: 213550123456)
const WHATSAPP_NUMBER = "213550000000";

function CheckoutContent() {
  const searchParams = useSearchParams();

  const productName = searchParams.get("name") ?? "Article en gros";
  const sku = searchParams.get("sku") ?? "N/A";
  const category = searchParams.get("category") ?? "Vêtements";
  const size = searchParams.get("size") ?? "Standard";
  const color = searchParams.get("color") ?? "Standard";
  const quantity = Number(searchParams.get("quantity") ?? "1") || 1;
  const packSize = Number(searchParams.get("packSize") ?? "1") || 1;
  const unitPrice = Number(searchParams.get("unitPrice") ?? "0") || 0;
  const totalPrice = Number(searchParams.get("totalPrice") ?? "0") || 0;

  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lastName.trim() || !firstName.trim() || !phone.trim()) {
      setErrorMessage(
        "Veuillez remplir au moins le nom, le prénom et le numéro de téléphone."
      );
      return;
    }
    setErrorMessage("");

    const messageLines = [
      "🛒 *NOUVELLE COMMANDE — HB GROSSISTE*",
      "────────────────────────",
      `👤 *Client :* ${lastName.trim()} ${firstName.trim()}`,
      `📞 *Téléphone :* ${phone.trim()}`,
      city.trim() ? `📍 *Ville / Adresse :* ${city.trim()}` : null,
      "",
      "📦 *DÉTAILS DE L'ARTICLE :*",
      `• *Produit :* ${productName}`,
      `• *Référence (SKU) :* ${sku}`,
      `• *Catégorie :* ${category}`,
      `• *Taille choisie :* ${size}`,
      `• *Couleur :* ${color}`,
      `• *Quantité :* ${quantity} pièces (Pack de ${packSize})`,
      `• *Prix unitaire :* ${unitPrice.toLocaleString("fr-FR")} DA`,
      `• *Total estimé :* *${totalPrice.toLocaleString("fr-FR")} DA*`,
      notes.trim() ? `\n📝 *Remarques :* ${notes.trim()}` : null,
    ].filter(Boolean);

    const encodedMessage = encodeURIComponent(messageLines.join("\n"));
    const whatsappUrl = `https://wa.me/${+213781999361}?text=${encodedMessage}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen px-4 py-10">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="mb-6 inline-block text-sm font-semibold transition hover:underline"
          style={{ color: "var(--brand-gold)" }}
        >
          ← Retour au catalogue HB Grossiste
        </Link>

        <div className="grid gap-8 md:grid-cols-2">
          {/* Récapitulatif du lot choisi */}
          <div
            className="rounded-2xl border p-6"
            style={{
              backgroundColor: "var(--brand-surface)",
              borderColor: "var(--brand-border)",
            }}
          >
            <span
              className="inline-block rounded-full px-3 py-1 text-xs font-bold"
              style={{
                backgroundColor: "rgba(232, 106, 23, 0.16)",
                color: "var(--brand-gold)",
              }}
            >
              Récapitulatif du lot
            </span>
            <h1 className="mt-3 text-xl font-extrabold">{productName}</h1>
            <p className="text-xs" style={{ color: "var(--brand-muted)" }}>
              SKU : {sku} · Catégorie : {category}
            </p>

            <div
              className="mt-5 space-y-2.5 border-t pt-4 text-sm"
              style={{ borderColor: "var(--brand-border)" }}
            >
              <div className="flex justify-between">
                <span style={{ color: "var(--brand-muted)" }}>Taille :</span>
                <strong style={{ color: "var(--brand-cream)" }}>{size}</strong>
              </div>
              <div className="flex justify-between">
                <span style={{ color: "var(--brand-muted)" }}>Couleur :</span>
                <strong style={{ color: "var(--brand-cream)" }}>{color}</strong>
              </div>
              <div className="flex justify-between">
                <span style={{ color: "var(--brand-muted)" }}>Quantité :</span>
                <strong style={{ color: "var(--brand-cream)" }}>
                  {quantity} pièces (Pack {packSize})
                </strong>
              </div>
              <div className="flex justify-between">
                <span style={{ color: "var(--brand-muted)" }}>Prix unitaire :</span>
                <strong style={{ color: "var(--brand-gold)" }}>
                  {unitPrice.toLocaleString("fr-FR")} DA
                </strong>
              </div>
            </div>

            <div
              className="mt-5 flex items-baseline justify-between border-t pt-4"
              style={{ borderColor: "var(--brand-border)" }}
            >
              <span className="text-sm font-bold">Total estimé</span>
              <span
                className="text-2xl font-extrabold"
                style={{ color: "var(--brand-orange)" }}
              >
                {totalPrice.toLocaleString("fr-FR")} DA
              </span>
            </div>
          </div>

          {/* Formulaire Nom, Prénom & Confirmation WhatsApp */}
          <form
            onSubmit={handleConfirmOrder}
            className="rounded-2xl border p-6"
            style={{
              backgroundColor: "var(--brand-surface)",
              borderColor: "var(--brand-border)",
            }}
          >
            <h2 className="text-xl font-extrabold">Informations du client</h2>
            <p
              className="mt-1 text-xs"
              style={{ color: "var(--brand-muted)" }}
            >
              Renseignez vos coordonnées puis cliquez sur Confirmer pour envoyer
              la commande sur WhatsApp.
            </p>

            {errorMessage && (
              <div className="mt-4 rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-xs font-semibold text-red-200">
                {errorMessage}
              </div>
            )}

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Nom *
                </label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Ex. : Mouhoune"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                  style={{
                    backgroundColor: "var(--brand-black)",
                    borderColor: "var(--brand-border)",
                    color: "var(--brand-cream)",
                  }}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Prénom *
                </label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Ex. : Yanis"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                  style={{
                    backgroundColor: "var(--brand-black)",
                    borderColor: "var(--brand-border)",
                    color: "var(--brand-cream)",
                  }}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Téléphone / WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ex. : 0550 00 00 00"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                  style={{
                    backgroundColor: "var(--brand-black)",
                    borderColor: "var(--brand-border)",
                    color: "var(--brand-cream)",
                  }}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Ville / Adresse de livraison
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ex. : Sidi Bel Abbès"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                  style={{
                    backgroundColor: "var(--brand-black)",
                    borderColor: "var(--brand-border)",
                    color: "var(--brand-cream)",
                  }}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Note supplémentaire (optionnel)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Précisions sur les tailles ou la livraison..."
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                  style={{
                    backgroundColor: "var(--brand-black)",
                    borderColor: "var(--brand-border)",
                    color: "var(--brand-cream)",
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              className="mt-6 w-full rounded-xl px-4 py-3 text-sm font-extrabold text-white transition hover:brightness-110"
              style={{
                background:
                  "linear-gradient(135deg, var(--brand-orange), var(--brand-gold))",
              }}
            >
              Confirmation de la commande (Envoyer WhatsApp)
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function CommanderPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm">
          Chargement du récapitulatif...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}