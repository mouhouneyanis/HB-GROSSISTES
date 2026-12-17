"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  createProductInSupabase,
  deleteProductInSupabase,
  getAllAdminProducts,
  updateProductInSupabase,
  uploadProductImage,
} from "@/app/lib/products-service";
import type { PriceTier, WholesaleProduct } from "@/app/types/product";

const ADMIN_PASSWORD =
  process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "HB2026Secret!";

const CATEGORIES = [
  "Ensembles",
  "Les Vestes",
  "Sweats & Hoodies",
  "T-Shirts & Polos",
  "Pantalons & Jeans",
] as const;

const DEFAULT_TIERS: PriceTier[] = [
  { minQuantity: 1, unitPrice: 2800 },
  { minQuantity: 5, unitPrice: 2600 },
  { minQuantity: 10, unitPrice: 2400 },
];

export default function AdminManageProductsPage() {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState("");

  // Liste des articles existants (réservée à l'admin connecté)
  const [products, setProducts] = useState<WholesaleProduct[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Champs produit (100% Gros par séries / packs)
  const [name, setName] = useState("");
  const [category, setCategory] =
    useState<(typeof CATEGORIES)[number]>("Ensembles");
  const [packSize, setPackSize] = useState(4);
  const [minSeries, setMinSeries] = useState(1);
  const [sizesText, setSizesText] = useState("S, M, L, XL");
  const [colorsText, setColorsText] = useState("Noir, Gris, Beige");
  const [inStock, setInStock] = useState(true);
  const [tiers, setTiers] = useState<PriceTier[]>(DEFAULT_TIERS);

  // Photos en direct (galerie / fichiers)
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  // État soumission
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadProducts = async () => {
    setIsLoadingProducts(true);
    try {
      const list = await getAllAdminProducts();
      setProducts(list);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  useEffect(() => {
    const saved = sessionStorage.getItem("hb_admin_unlocked");
    if (saved === "true") {
      setIsUnlocked(true);
      void loadProducts();
    }
  }, []);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === ADMIN_PASSWORD) {
      sessionStorage.setItem("hb_admin_unlocked", "true");
      setIsUnlocked(true);
      setAuthError("");
      void loadProducts();
    } else {
      setAuthError("Mot de passe incorrect.");
    }
  };

  const handleLock = () => {
    sessionStorage.removeItem("hb_admin_unlocked");
    setIsUnlocked(false);
    setPasswordInput("");
    setEditingProductId(null);
  };

  const resetForm = () => {
    setEditingProductId(null);
    setExistingImages([]);
    setName("");
    setCategory("Ensembles");
    setPackSize(4);
    setMinSeries(1);
    setSizesText("S, M, L, XL");
    setColorsText("Noir, Gris, Beige");
    setInStock(true);
    setTiers(DEFAULT_TIERS);
    previewUrls.forEach((url) => URL.revokeObjectURL(url));
    setSelectedFiles([]);
    setPreviewUrls([]);
  };

  const startEditProduct = (product: WholesaleProduct) => {
    setStatusMessage(null);
    setEditingProductId(product.id);
    setExistingImages(product.images ?? []);
    setName(product.name);
    const matchedCategory = CATEGORIES.find((c) => c === product.category);
    setCategory(matchedCategory ?? "Ensembles");
    setPackSize(product.packSize || 4);
    setMinSeries(product.wholesaleMinQty || 1);
    setSizesText((product.sizes ?? []).join(", "));
    setColorsText((product.colors ?? []).join(", "));
    setInStock(Boolean(product.inStock));
    setTiers(
      product.priceTiers && product.priceTiers.length > 0
        ? product.priceTiers
        : [{ minQuantity: 1, unitPrice: product.wholesalePrice || 2500 }]
    );
    previewUrls.forEach((url) => URL.revokeObjectURL(url));
    setSelectedFiles([]);
    setPreviewUrls([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteProduct = async (product: WholesaleProduct) => {
    const confirmed = window.confirm(
      `Supprimer définitivement l'article "${product.name}" ?`
    );
    if (!confirmed) return;

    setStatusMessage(null);
    setDeletingId(product.id);
    try {
      const res = await deleteProductInSupabase(product.id);
      if (!res.ok) {
        setStatusMessage({
          type: "error",
          text: `Erreur suppression : ${res.error}`,
        });
      } else {
        if (editingProductId === product.id) {
          resetForm();
        }
        setStatusMessage({
          type: "success",
          text: `Article "${product.name}" supprimé.`,
        });
        await loadProducts();
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newFiles = Array.from(e.target.files ?? []);
    if (!newFiles.length) return;

    setSelectedFiles((prev) => [...prev, ...newFiles]);
    const newPreviews = newFiles.map((file) => URL.createObjectURL(file));
    setPreviewUrls((prev) => [...prev, ...newPreviews]);
  };

  const removePhoto = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviewUrls((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target);
      return prev.filter((_, i) => i !== index);
    });
  };

  const updateTier = (
    index: number,
    field: "minQuantity" | "unitPrice",
    value: number
  ) => {
    setTiers((prev) =>
      prev.map((t, idx) => (idx === index ? { ...t, [field]: value } : t))
    );
  };

  const addTierRow = () => {
    const last = tiers[tiers.length - 1];
    setTiers((prev) => [
      ...prev,
      {
        minQuantity: (last?.minQuantity ?? 5) + 5,
        unitPrice: Math.max(0, (last?.unitPrice ?? 2500) - 200),
      },
    ]);
  };

  const removeTierRow = (index: number) => {
    setTiers((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!name.trim()) {
      setStatusMessage({
        type: "error",
        text: "Le nom de l'article est obligatoire.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const uploadedUrls: string[] = [];
      for (const file of selectedFiles) {
        const publicUrl = await uploadProductImage(file);
        if (publicUrl) uploadedUrls.push(publicUrl);
      }

      const finalImages =
        uploadedUrls.length > 0 ? uploadedUrls : existingImages;

      const sizes = sizesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const colors = colorsText
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);

      const cleanTiers = tiers
        .filter((t) => t.minQuantity > 0 && t.unitPrice > 0)
        .sort((a, b) => a.minQuantity - b.minQuantity);

      const commonPayload = {
        name: name.trim(),
        category,
        packSize: Math.max(1, packSize),
        wholesaleMinQty: Math.max(1, minSeries),
        wholesalePrice: cleanTiers[0]?.unitPrice ?? 0,
        sizes,
        colors,
        priceTiers: cleanTiers,
        images: finalImages,
        inStock,
      };

      const result = editingProductId
        ? await updateProductInSupabase({ id: editingProductId, ...commonPayload })
        : await createProductInSupabase(commonPayload);

      if (!result.ok) {
        setStatusMessage({
          type: "error",
          text: `Erreur Supabase : ${result.error}`,
        });
      } else {
        setStatusMessage({
          type: "success",
          text: editingProductId
            ? "Article modifié avec succès !"
            : "Article en gros publié avec succès !",
        });
        resetForm();
        await loadProducts();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isUnlocked) {
    return (
      <main
        className="flex min-h-screen items-center justify-center px-4"
        style={{ backgroundColor: "var(--brand-black)" }}
      >
        <form
          onSubmit={handleUnlock}
          className="w-full max-w-md rounded-2xl border p-6 shadow-xl"
          style={{
            backgroundColor: "var(--brand-surface)",
            borderColor: "var(--brand-border)",
          }}
        >
          <div className="mb-4 flex items-center justify-between">
            <span
              className="rounded-full px-3 py-1 text-xs font-bold"
              style={{
                backgroundColor: "rgba(232, 106, 23, 0.2)",
                color: "var(--brand-gold)",
              }}
            >
              Administration · HB Grossiste
            </span>
            <Link
              href="/"
              className="text-xs underline"
              style={{ color: "var(--brand-muted)" }}
            >
              Retour boutique
            </Link>
          </div>

          <h1
            className="text-xl font-extrabold"
            style={{ color: "var(--brand-cream)" }}
          >
            Connexion Administrateur
          </h1>
          <input
            type="password"
            placeholder="Mot de passe secret"
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            className="mt-4 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
            style={{
              backgroundColor: "var(--brand-black)",
              borderColor: "var(--brand-border)",
              color: "var(--brand-cream)",
            }}
            required
          />

          {authError && (
            <p className="mt-2 text-xs font-semibold text-red-400">
              {authError}
            </p>
          )}

          <button
            type="submit"
            className="mt-4 w-full rounded-xl py-2.5 text-sm font-extrabold text-white transition hover:brightness-110"
            style={{
              background:
                "linear-gradient(135deg, var(--brand-orange), var(--brand-gold))",
            }}
          >
            Déverrouiller
          </button>
        </form>
      </main>
    );
  }

  return (
    <main
      className="min-h-screen px-4 py-8"
      style={{ backgroundColor: "var(--brand-black)" }}
    >
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1
              className="text-2xl font-extrabold"
              style={{ color: "var(--brand-cream)" }}
            >
              {editingProductId
                ? "Modifier l'article (Gros · Séries)"
                : "Ajouter un article (Gros · Séries)"}
            </h1>
            <p className="text-xs" style={{ color: "var(--brand-muted)" }}>
              Espace réservé à l&apos;administration — Ajout, modification et suppression
            </p>
          </div>

          <div className="flex items-center gap-2">
            {editingProductId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border px-3.5 py-2 text-xs font-bold"
                style={{
                  backgroundColor: "var(--brand-surface)",
                  borderColor: "var(--brand-border)",
                  color: "var(--brand-gold)",
                }}
              >
                Annuler la modification
              </button>
            )}
            <Link
              href="/"
              className="rounded-xl border px-3.5 py-2 text-xs font-bold"
              style={{
                backgroundColor: "var(--brand-surface)",
                borderColor: "var(--brand-border)",
                color: "var(--brand-cream)",
              }}
            >
              Voir la boutique
            </Link>
            <button
              type="button"
              onClick={handleLock}
              className="rounded-xl border px-3.5 py-2 text-xs font-bold text-red-400"
              style={{
                backgroundColor: "var(--brand-surface)",
                borderColor: "var(--brand-border)",
              }}
            >
              Verrouiller
            </button>
          </div>
        </div>

        {/* Formulaire Ajout / Modification */}
        <form
          onSubmit={handleSubmitProduct}
          className="space-y-5 rounded-2xl border p-6"
          style={{
            backgroundColor: "var(--brand-surface)",
            borderColor: "var(--brand-border)",
          }}
        >
          <div>
            <label
              className="mb-1 block text-xs font-semibold"
              style={{ color: "var(--brand-muted)" }}
            >
              Nom de l&apos;article *
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Ensemble Survêtement Molleton"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
              style={{
                backgroundColor: "var(--brand-black)",
                borderColor: "var(--brand-border)",
                color: "var(--brand-cream)",
              }}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                className="mb-1 block text-xs font-semibold"
                style={{ color: "var(--brand-muted)" }}
              >
                Catégorie
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as (typeof CATEGORIES)[number])
                }
                className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: "var(--brand-black)",
                  borderColor: "var(--brand-border)",
                  color: "var(--brand-cream)",
                }}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                className="mb-1 block text-xs font-semibold"
                style={{ color: "var(--brand-muted)" }}
              >
                Articles par série (pack)
              </label>
              <input
                type="number"
                min={1}
                value={packSize}
                onChange={(e) => setPackSize(Number(e.target.value))}
                className="w-full rounded-xl border px-3 py-2 text-sm font-bold outline-none"
                style={{
                  backgroundColor: "var(--brand-black)",
                  borderColor: "var(--brand-border)",
                  color: "var(--brand-gold)",
                }}
              />
            </div>

            <div>
              <label
                className="mb-1 block text-xs font-semibold"
                style={{ color: "var(--brand-muted)" }}
              >
                Minimum de séries
              </label>
              <input
                type="number"
                min={1}
                value={minSeries}
                onChange={(e) => setMinSeries(Number(e.target.value))}
                className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: "var(--brand-black)",
                  borderColor: "var(--brand-border)",
                  color: "var(--brand-cream)",
                }}
              />
            </div>
          </div>

          <p className="text-xs" style={{ color: "var(--brand-gold)" }}>
            1 série = <strong>{packSize} articles</strong> · Minimum :{" "}
            <strong>{minSeries * packSize} articles</strong>.
          </p>

          {/* Paliers dégressifs par nombre de séries */}
          <div
            className="rounded-xl border p-4"
            style={{
              backgroundColor: "var(--brand-black)",
              borderColor: "var(--brand-border)",
            }}
          >
            <div className="mb-2 flex items-center justify-between">
              <span
                className="text-xs font-bold"
                style={{ color: "var(--brand-cream)" }}
              >
                Paliers de prix (en DA par article selon le nombre de séries)
              </span>
              <button
                type="button"
                onClick={addTierRow}
                className="rounded-lg px-2.5 py-1 text-xs font-bold"
                style={{
                  backgroundColor: "rgba(232, 106, 23, 0.2)",
                  color: "var(--brand-gold)",
                }}
              >
                + Palier
              </button>
            </div>

            <div className="space-y-2">
              {tiers.map((tier, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={tier.minQuantity}
                    onChange={(e) =>
                      updateTier(idx, "minQuantity", Number(e.target.value))
                    }
                    className="w-1/2 rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                    style={{
                      backgroundColor: "var(--brand-surface)",
                      borderColor: "var(--brand-border)",
                      color: "var(--brand-cream)",
                    }}
                    placeholder="À partir de X séries"
                  />
                  <input
                    type="number"
                    min={0}
                    value={tier.unitPrice}
                    onChange={(e) =>
                      updateTier(idx, "unitPrice", Number(e.target.value))
                    }
                    className="w-1/2 rounded-lg border px-2.5 py-1.5 text-xs font-bold outline-none"
                    style={{
                      backgroundColor: "var(--brand-surface)",
                      borderColor: "var(--brand-border)",
                      color: "var(--brand-orange)",
                    }}
                    placeholder="Prix unitaire (DA)"
                  />
                  {tiers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTierRow(idx)}
                      className="px-2 text-xs font-bold text-red-400"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Tailles & Couleurs */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                className="mb-1 block text-xs font-semibold"
                style={{ color: "var(--brand-muted)" }}
              >
                Tailles dans la série
              </label>
              <input
                type="text"
                value={sizesText}
                onChange={(e) => setSizesText(e.target.value)}
                placeholder="S, M, L, XL"
                className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: "var(--brand-black)",
                  borderColor: "var(--brand-border)",
                  color: "var(--brand-cream)",
                }}
              />
            </div>

            <div>
              <label
                className="mb-1 block text-xs font-semibold"
                style={{ color: "var(--brand-muted)" }}
              >
                Couleurs disponibles
              </label>
              <input
                type="text"
                value={colorsText}
                onChange={(e) => setColorsText(e.target.value)}
                placeholder="Noir, Gris, Beige"
                className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: "var(--brand-black)",
                  borderColor: "var(--brand-border)",
                  color: "var(--brand-cream)",
                }}
              />
            </div>
          </div>

          {/* Photos en direct */}
          <div
            className="rounded-xl border p-4"
            style={{
              backgroundColor: "var(--brand-black)",
              borderColor: "var(--brand-border)",
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFilesSelected}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed py-5 text-sm font-bold transition hover:brightness-110"
              style={{
                borderColor: "var(--brand-orange)",
                color: "var(--brand-gold)",
                backgroundColor: "rgba(232, 106, 23, 0.08)",
              }}
            >
              <span className="text-xl">+</span>
              <span>
                {editingProductId
                  ? "Remplacer les photos (optionnel)"
                  : "Ajouter des photos depuis le téléphone / PC"}
              </span>
            </button>

            {previewUrls.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {previewUrls.map((url, idx) => (
                  <div
                    key={url}
                    className="relative overflow-hidden rounded-lg border bg-white"
                    style={{ borderColor: "var(--brand-border)" }}
                  >
                    <img
                      src={url}
                      alt={`Aperçu ${idx + 1}`}
                      className="h-24 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(idx)}
                      aria-label="Retirer cette photo"
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-xs font-bold text-white"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-neutral-200">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => setInStock(e.target.checked)}
            />
            Article en stock (visible sur le site)
          </label>

          {statusMessage && (
            <div
              className="rounded-xl border p-3 text-xs font-semibold"
              style={{
                backgroundColor:
                  statusMessage.type === "success"
                    ? "rgba(22, 163, 74, 0.15)"
                    : "rgba(220, 38, 38, 0.15)",
                borderColor:
                  statusMessage.type === "success" ? "#16a34a" : "#dc2626",
                color:
                  statusMessage.type === "success" ? "#86efac" : "#fca5a5",
              }}
            >
              {statusMessage.text}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl py-3 text-sm font-extrabold text-white transition hover:brightness-110 disabled:opacity-50"
            style={{
              background:
                "linear-gradient(135deg, var(--brand-orange), var(--brand-gold))",
            }}
          >
            {isSubmitting
              ? "Enregistrement en cours..."
              : editingProductId
                ? "Enregistrer les modifications"
                : "Publier l'article"}
          </button>
        </form>

        {/* Liste des articles existants (Modifier / Supprimer) */}
        <section
          className="space-y-4 rounded-2xl border p-6"
          style={{
            backgroundColor: "var(--brand-surface)",
            borderColor: "var(--brand-border)",
          }}
        >
          <div className="flex items-center justify-between">
            <h2
              className="text-lg font-extrabold"
              style={{ color: "var(--brand-cream)" }}
            >
              Articles publiés ({products.length})
            </h2>
            <button
              type="button"
              onClick={() => void loadProducts()}
              className="rounded-lg border px-3 py-1.5 text-xs font-bold"
              style={{
                backgroundColor: "var(--brand-black)",
                borderColor: "var(--brand-border)",
                color: "var(--brand-gold)",
              }}
            >
              Actualiser
            </button>
          </div>

          {isLoadingProducts ? (
            <p className="text-xs" style={{ color: "var(--brand-muted)" }}>
              Chargement des articles...
            </p>
          ) : products.length === 0 ? (
            <p className="text-xs" style={{ color: "var(--brand-muted)" }}>
              Aucun article enregistré pour le moment.
            </p>
          ) : (
            <div className="space-y-3">
              {products.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center"
                  style={{
                    backgroundColor: "var(--brand-black)",
                    borderColor: "var(--brand-border)",
                  }}
                >
                  <div className="flex items-center gap-3">
                    {item.images?.[0] ? (
                      <img
                        src={item.images[0]}
                        alt={item.name}
                        className="h-14 w-14 shrink-0 rounded-lg object-cover bg-white"
                      />
                    ) : (
                      <div
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg text-xs"
                        style={{
                          backgroundColor: "var(--brand-surface)",
                          color: "var(--brand-muted)",
                        }}
                      >
                        Photo
                      </div>
                    )}
                    <div>
                      <p
                        className="text-sm font-bold"
                        style={{ color: "var(--brand-cream)" }}
                      >
                        {item.name}
                      </p>
                      <p
                        className="text-xs"
                        style={{ color: "var(--brand-muted)" }}
                      >
                        {item.category} · {item.packSize} pcs/série · Min{" "}
                        {item.wholesaleMinQty} série(s) ·{" "}
                        <span style={{ color: "var(--brand-gold)" }}>
                          {item.wholesalePrice} DA
                        </span>{" "}
                        · {item.inStock ? "En stock" : "Rupture"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => startEditProduct(item)}
                      className="rounded-lg border px-3 py-1.5 text-xs font-bold transition hover:brightness-110"
                      style={{
                        borderColor: "var(--brand-orange)",
                        color: "var(--brand-gold)",
                      }}
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => void handleDeleteProduct(item)}
                      className="rounded-lg border border-red-500/50 bg-red-950/30 px-3 py-1.5 text-xs font-bold text-red-300 transition hover:bg-red-900/40 disabled:opacity-50"
                    >
                      {deletingId === item.id ? "Suppression..." : "Supprimer"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}