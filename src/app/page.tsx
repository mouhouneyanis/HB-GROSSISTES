"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import Navbar from "@/app/components/Navbar";
import WholesaleCard from "@/app/components/WholesaleCard";
import { CATEGORIES } from "@/app/data/products";
import { getWholesaleProducts } from "@/app/lib/products-service";
import { ProductCategory, WholesaleProduct } from "@/app/types/product";

export default function HomePage() {
  const [products, setProducts] = useState<WholesaleProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] =
    useState<ProductCategory>("Tout");
  const [searchQuery, setSearchQuery] = useState("");
  const [focusedProductId, setFocusedProductId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getWholesaleProducts().then((items) => {
      if (active) {
        setProducts(items);
        if (items.length > 0) {
          setFocusedProductId(items[0].id);
        }
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
  selectedCategory === "Tout" ||
  (selectedCategory === "Gros" &&
    (product.saleType === "Gros" || product.saleType === "Gros & Détail")) ||
  (selectedCategory === "Détail" &&
    (product.saleType === "Détail" || product.saleType === "Gros & Détail")) ||
  product.category === selectedCategory;

      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.colors.some((c) => c.toLowerCase().includes(query)) ||
        product.sizes.some((s) => s.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  return (
    <div className="min-h-screen">
      <Navbar searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <main className="mx-auto max-w-7xl px-4 py-8">
        {/* Bannière d'accueil HB Grossiste */}
        <section
          className="relative mb-8 overflow-hidden rounded-3xl border p-6 sm:p-10"
          style={{
            background:
              "radial-gradient(circle at top right, rgba(232, 106, 23, 0.22), var(--brand-surface) 60%)",
            borderColor: "var(--brand-border)",
          }}
        >
          <div className="flex flex-col items-center gap-6 md:flex-row md:justify-between">
            <div className="max-w-2xl text-center md:text-left">
              <span
                className="inline-block rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: "rgba(232, 106, 23, 0.15)",
                  color: "var(--brand-gold)",
                  border: "1px solid rgba(245, 158, 11, 0.3)",
                }}
              >
                HB Grossiste · ملابس رجال بالجملة
              </span>

              <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                HB Grossiste :{" "}
                <span style={{ color: "var(--brand-orange)" }}>
                  Vêtements, Ensembles &amp; Chaussures
                </span>
              </h1>

              <p
                className="mt-3 text-sm sm:text-base"
                style={{ color: "var(--brand-muted)" }}
              >
                Cliquez sur un article pour le mettre en avant, parcourez ses
                photos, sélectionnez une ou plusieurs tailles, choisissez le
                mode <strong>Gros (min. 50)</strong> ou{" "}
                <strong>Détail (1 pc)</strong> puis validez votre commande.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                {[
                  "Gros dès 50 pcs (أسعار الجملة)",
                  "Détail dès 1 pc",
                  "Multi-tailles & carrousel",
                  "Commande directe WhatsApp",
                ].map((badge) => (
                  <div
                    key={badge}
                    className="rounded-xl border px-3 py-2 text-center font-medium"
                    style={{
                      backgroundColor: "var(--brand-black)",
                      borderColor: "var(--brand-border)",
                      color: "var(--brand-cream)",
                    }}
                  >
                    {badge}
                  </div>
                ))}
              </div>
            </div>

            <div
              className="relative h-40 w-40 shrink-0 overflow-hidden rounded-full border-2 sm:h-48 sm:w-48"
              style={{
                borderColor: "var(--brand-orange)",
                boxShadow: "0 0 35px rgba(232, 106, 23, 0.25)",
              }}
            >
              <Image
                src="/logo.jpg"
                alt="HB Grossiste"
                fill
                className="object-cover"
                priority
              />
            </div>
          </div>
        </section>

        {/* Filtre par catégories */}
        <section className="mb-6 flex flex-wrap items-center gap-2">
          {CATEGORIES.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className="rounded-full px-4 py-2 text-sm font-semibold transition"
                style={
                  isActive
                    ? {
                        background:
                          "linear-gradient(135deg, var(--brand-orange), var(--brand-gold))",
                        color: "#ffffff",
                      }
                    : {
                        backgroundColor: "var(--brand-surface)",
                        border: "1px solid var(--brand-border)",
                        color: "var(--brand-muted)",
                      }
                }
              >
                {category}
              </button>
            );
          })}
        </section>

        {/* Grille des articles */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">
              {selectedCategory === "Tout"
                ? "Tous les articles disponibles"
                : `Catégorie : ${selectedCategory}`}
            </h2>
            <span className="text-sm" style={{ color: "var(--brand-muted)" }}>
              {loading
                ? "Chargement..."
                : `${filteredProducts.length} article${
                    filteredProducts.length > 1 ? "s" : ""
                  }`}
            </span>
          </div>

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-96 animate-pulse rounded-2xl border"
                  style={{
                    backgroundColor: "var(--brand-surface)",
                    borderColor: "var(--brand-border)",
                  }}
                />
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => (
                <WholesaleCard
                  key={product.id}
                  product={product}
                  isFocused={focusedProductId === product.id}
                  onFocusProduct={setFocusedProductId}
                />
              ))}
            </div>
          ) : (
            <div
              className="rounded-2xl border border-dashed p-12 text-center"
              style={{
                backgroundColor: "var(--brand-surface)",
                borderColor: "var(--brand-border)",
              }}
            >
              <p className="text-base font-semibold">Aucun article trouvé</p>
              <p
                className="mt-1 text-sm"
                style={{ color: "var(--brand-muted)" }}
              >
                Essayez un autre mot-clé ou réinitialisez les filtres.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("Tout");
                  setSearchQuery("");
                }}
                className="mt-4 rounded-xl px-4 py-2 text-sm font-bold text-white"
                style={{ backgroundColor: "var(--brand-orange)" }}
              >
                Réinitialiser les filtres
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}