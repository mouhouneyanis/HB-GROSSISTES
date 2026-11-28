"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PriceTier, WholesaleProduct } from "@/app/types/product";

interface WholesaleCardProps {
  product: WholesaleProduct;
  isFocused: boolean;
  onFocusProduct: (id: string) => void;
}

type PurchaseMode = "gros" | "detail";

function getSortedTiers(tiers: PriceTier[]): PriceTier[] {
  return [...tiers]
    .filter((t) => Number(t.minQuantity) > 0 && Number(t.unitPrice) >= 0)
    .sort((a, b) => a.minQuantity - b.minQuantity);
}

export function getUnitPriceForQuantity(
  product: WholesaleProduct,
  quantity: number,
  mode: PurchaseMode
): number {
  if (mode === "detail") {
    return Number(product.retailPrice) || 0;
  }

  const tiers = getSortedTiers(product.priceTiers);
  let activePrice = Number(product.wholesalePrice) || tiers[0]?.unitPrice || 0;

  for (const tier of tiers) {
    if (quantity >= tier.minQuantity) {
      activePrice = Number(tier.unitPrice);
    }
  }

  return activePrice;
}

export default function WholesaleCard({
  product,
  isFocused,
  onFocusProduct,
}: WholesaleCardProps) {
  const router = useRouter();

  const minWholesale = Math.max(1, Number(product.wholesaleMinQty) || 50);
  const canDoWholesale =
    product.saleType === "Gros" || product.saleType === "Gros & Détail";
  const canDoRetail =
    product.saleType === "Détail" || product.saleType === "Gros & Détail";

  const initialMode: PurchaseMode = canDoWholesale ? "gros" : "detail";
  const initialQty = initialMode === "gros" ? minWholesale : 1;

  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [purchaseMode, setPurchaseMode] = useState<PurchaseMode>(initialMode);
  const [selectedSizes, setSelectedSizes] = useState<string[]>(
    product.sizes.length > 0 ? [product.sizes[0]] : ["Standard"]
  );
  const [selectedColor, setSelectedColor] = useState<string>(
    product.colors[0] ?? "Standard"
  );
  const [quantity, setQuantity] = useState<number>(initialQty);
  const [qtyInputRaw, setQtyInputRaw] = useState<string>(String(initialQty));

  // Synchronise le mode et la quantité si l'article change depuis Supabase
  useEffect(() => {
    const nextMode: PurchaseMode =
      product.saleType === "Détail" ? "detail" : "gros";
    const nextMin = Math.max(1, Number(product.wholesaleMinQty) || 50);
    const nextQty = nextMode === "gros" ? nextMin : 1;

    setPurchaseMode(nextMode);
    setQuantity(nextQty);
    setQtyInputRaw(String(nextQty));
    setCurrentImageIndex(0);
    setSelectedSizes(
      product.sizes.length > 0 ? [product.sizes[0]] : ["Standard"]
    );
    setSelectedColor(product.colors[0] ?? "Standard");
  }, [
    product.id,
    product.saleType,
    product.wholesaleMinQty,
    product.sizes,
    product.colors,
  ]);

  const images = product.images ?? [];
  const hasMultipleImages = images.length > 1;
  const activeImage = images[currentImageIndex] ?? null;

  const sortedTiers = useMemo(
    () => getSortedTiers(product.priceTiers),
    [product.priceTiers]
  );

  const toggleSize = (size: string) => {
    onFocusProduct(product.id);
    setSelectedSizes((prev) => {
      if (prev.includes(size)) {
        return prev.length > 1 ? prev.filter((item) => item !== size) : prev;
      }
      return [...prev, size];
    });
  };

  const handleModeChange = (nextMode: PurchaseMode) => {
    if (nextMode === "gros" && !canDoWholesale) return;
    if (nextMode === "detail" && !canDoRetail) return;

    onFocusProduct(product.id);
    setPurchaseMode(nextMode);

    if (nextMode === "gros") {
      const enforcedQty = Math.max(minWholesale, quantity);
      setQuantity(enforcedQty);
      setQtyInputRaw(String(enforcedQty));
    } else {
      setQuantity(1);
      setQtyInputRaw("1");
    }
  };

  const handleQuantityChange = (rawValue: string) => {
    onFocusProduct(product.id);
    const digitsOnly = rawValue.replace(/\D/g, "");

    if (purchaseMode === "gros") {
      if (digitsOnly === "") {
        setQtyInputRaw("");
        setQuantity(minWholesale);
        return;
      }
      const parsed = Number(digitsOnly);
      if (parsed < minWholesale) {
        setQtyInputRaw(String(minWholesale));
        setQuantity(minWholesale);
      } else {
        setQtyInputRaw(String(parsed));
        setQuantity(parsed);
      }
    } else {
      if (digitsOnly === "") {
        setQtyInputRaw("");
        setQuantity(1);
        return;
      }
      const parsed = Math.max(1, Number(digitsOnly));
      setQtyInputRaw(String(parsed));
      setQuantity(parsed);
    }
  };

  const handleQuantityBlur = () => {
    if (purchaseMode === "gros") {
      const safeQty = Math.max(minWholesale, quantity || minWholesale);
      setQuantity(safeQty);
      setQtyInputRaw(String(safeQty));
    } else {
      const safeQty = Math.max(1, quantity || 1);
      setQuantity(safeQty);
      setQtyInputRaw(String(safeQty));
    }
  };

  const effectiveQuantity =
    purchaseMode === "gros"
      ? Math.max(minWholesale, quantity)
      : Math.max(1, quantity);

  const activeTier = useMemo(() => {
    if (purchaseMode !== "gros") return null;
    let matched: PriceTier | null = null;
    for (const tier of sortedTiers) {
      if (effectiveQuantity >= tier.minQuantity) {
        matched = tier;
      }
    }
    return matched;
  }, [purchaseMode, sortedTiers, effectiveQuantity]);

  const nextTier = useMemo(() => {
    if (purchaseMode !== "gros") return null;
    return (
      sortedTiers.find((tier) => tier.minQuantity > effectiveQuantity) ?? null
    );
  }, [purchaseMode, sortedTiers, effectiveQuantity]);

  const unitPrice = useMemo(
    () => getUnitPriceForQuantity(product, effectiveQuantity, purchaseMode),
    [product, effectiveQuantity, purchaseMode]
  );

  const totalPrice = unitPrice * effectiveQuantity;

  const quickQuantities = useMemo(() => {
    if (purchaseMode === "detail") {
      return [1, 2, 5];
    }
    const tierQuantities = sortedTiers.map((t) => t.minQuantity);
    return Array.from(new Set([minWholesale, ...tierQuantities, 100, 200]))
      .filter((n) => n >= minWholesale)
      .sort((a, b) => a - b)
      .slice(0, 4);
  }, [purchaseMode, sortedTiers, minWholesale]);

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    onFocusProduct(product.id);
    if (images.length === 0) return;
    setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    onFocusProduct(product.id);
    if (images.length === 0) return;
    setCurrentImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleGoToCheckout = (e: React.MouseEvent) => {
    e.stopPropagation();
    const finalQty =
      purchaseMode === "gros"
        ? Math.max(minWholesale, quantity)
        : Math.max(1, quantity);
    const finalUnitPrice = getUnitPriceForQuantity(
      product,
      finalQty,
      purchaseMode
    );
    const sizesLabel =
      selectedSizes.length > 0 ? selectedSizes.join(", ") : "Standard";

    const params = new URLSearchParams({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      category: product.category,
      mode: purchaseMode === "gros" ? "Gros" : "Détail",
      size: sizesLabel,
      color: selectedColor,
      quantity: String(finalQty),
      packSize: String(product.packSize),
      unitPrice: String(finalUnitPrice),
      totalPrice: String(finalUnitPrice * finalQty),
    });

    router.push(`/commander?${params.toString()}`);
  };

  return (
    <article
      onClick={() => onFocusProduct(product.id)}
      className="flex cursor-pointer flex-col justify-between rounded-2xl border p-4 transition-all duration-200"
      style={{
        backgroundColor: isFocused ? "#191512" : "var(--brand-surface)",
        borderColor: isFocused ? "var(--brand-orange)" : "var(--brand-border)",
        boxShadow: isFocused
          ? "0 0 0 2px rgba(245, 158, 11, 0.35), 0 14px 35px rgba(232, 106, 23, 0.25)"
          : "none",
        transform: isFocused ? "translateY(-3px)" : "none",
      }}
    >
      <div>
        {/* Zone photo avec défilement multi-photos */}
        <div
          className="group relative mb-3 flex h-64 w-full items-center justify-center overflow-hidden rounded-xl border"
          style={{
            backgroundColor: "#ffffff",
            borderColor: isFocused
              ? "rgba(245, 158, 11, 0.6)"
              : "var(--brand-border)",
          }}
        >
          {activeImage ? (
            <img
              src={activeImage}
              alt={`${product.name} - vue ${currentImageIndex + 1}`}
              className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <span className="text-xs text-neutral-500">
              Aucune photo ajoutée
            </span>
          )}

          <span
            className="absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold shadow"
            style={{
              backgroundColor: "rgba(10, 10, 10, 0.85)",
              color: "var(--brand-gold)",
              border: "1px solid rgba(232, 106, 23, 0.5)",
            }}
          >
            {product.category}
          </span>

          {hasMultipleImages && (
            <span
              className="absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
              style={{ backgroundColor: "rgba(10, 10, 10, 0.75)" }}
            >
              {currentImageIndex + 1} / {images.length}
            </span>
          )}

          {hasMultipleImages && (
            <>
              <button
                type="button"
                onClick={handlePrevImage}
                aria-label="Photo précédente"
                className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-base font-bold text-white shadow transition hover:scale-110"
                style={{ backgroundColor: "rgba(10, 10, 10, 0.75)" }}
              >
                ‹
              </button>
              <button
                type="button"
                onClick={handleNextImage}
                aria-label="Photo suivante"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-base font-bold text-white shadow transition hover:scale-110"
                style={{ backgroundColor: "rgba(10, 10, 10, 0.75)" }}
              >
                ›
              </button>

              <div
                className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full px-2.5 py-1"
                style={{ backgroundColor: "rgba(10, 10, 10, 0.65)" }}
                onClick={(e) => e.stopPropagation()}
              >
                {images.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      onFocusProduct(product.id);
                      setCurrentImageIndex(idx);
                    }}
                    aria-label={`Voir photo ${idx + 1}`}
                    className="h-2 rounded-full transition-all"
                    style={{
                      width: idx === currentImageIndex ? "16px" : "8px",
                      backgroundColor:
                        idx === currentImageIndex
                          ? "var(--brand-orange)"
                          : "#a8a29e",
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        <div
          className="flex items-center justify-between text-xs"
          style={{ color: "var(--brand-muted)" }}
        >
          <span>Réf : {product.sku}</span>
          <span>{product.saleType}</span>
        </div>

        <h3
          className="mt-1 text-base font-bold"
          style={{ color: "var(--brand-cream)" }}
        >
          {product.name}
        </h3>

        {/* Choix du mode : Gros / Détail selon Supabase */}
        {canDoWholesale && canDoRetail && (
          <div
            className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl border p-1"
            style={{
              backgroundColor: "var(--brand-black)",
              borderColor: "var(--brand-border)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => handleModeChange("gros")}
              className="rounded-lg py-1.5 text-xs font-bold transition"
              style={
                purchaseMode === "gros"
                  ? {
                      background:
                        "linear-gradient(135deg, var(--brand-orange), var(--brand-gold))",
                      color: "#ffffff",
                    }
                  : { color: "var(--brand-muted)" }
              }
            >
              Gros (min. {minWholesale})
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("detail")}
              className="rounded-lg py-1.5 text-xs font-bold transition"
              style={
                purchaseMode === "detail"
                  ? {
                      background:
                        "linear-gradient(135deg, var(--brand-orange), var(--brand-gold))",
                      color: "#ffffff",
                    }
                  : { color: "var(--brand-muted)" }
              }
            >
              Détail ({Number(product.retailPrice || 0).toLocaleString("fr-FR")}{" "}
              DA)
            </button>
          </div>
        )}

        {/* Sélection MULTI-TAILLES */}
        {product.sizes.length > 0 && (
          <div className="mt-3" onClick={(e) => e.stopPropagation()}>
            <div className="mb-1.5 flex items-center justify-between">
              <p
                className="text-xs font-semibold"
                style={{ color: "var(--brand-muted)" }}
              >
                Tailles (multi-choix) :
              </p>
              <span
                className="text-[11px] font-bold"
                style={{ color: "var(--brand-gold)" }}
              >
                {selectedSizes.join(", ")}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {product.sizes.map((size) => {
                const active = selectedSizes.includes(size);
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => toggleSize(size)}
                    className="rounded-lg px-2.5 py-1 text-xs font-bold transition"
                    style={
                      active
                        ? {
                            backgroundColor: "var(--brand-orange)",
                            color: "#ffffff",
                            boxShadow: "0 0 0 1px var(--brand-gold)",
                          }
                        : {
                            backgroundColor: "var(--brand-black)",
                            border: "1px solid var(--brand-border)",
                            color: "var(--brand-cream)",
                          }
                    }
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Sélection couleur */}
        {product.colors.length > 0 && (
          <div className="mt-2.5" onClick={(e) => e.stopPropagation()}>
            <p
              className="mb-1 text-xs font-semibold"
              style={{ color: "var(--brand-muted)" }}
            >
              Couleur :
            </p>
            <div className="flex flex-wrap gap-1.5">
              {product.colors.map((color) => {
                const active = selectedColor === color;
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => {
                      onFocusProduct(product.id);
                      setSelectedColor(color);
                    }}
                    className="rounded-lg px-2.5 py-1 text-xs font-medium transition"
                    style={
                      active
                        ? {
                            backgroundColor: "rgba(245, 158, 11, 0.2)",
                            border: "1px solid var(--brand-gold)",
                            color: "var(--brand-gold)",
                          }
                        : {
                            backgroundColor: "var(--brand-black)",
                            border: "1px solid var(--brand-border)",
                            color: "var(--brand-muted)",
                          }
                    }
                  >
                    {color}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Quantité & Tarifs dégressifs */}
        <div
          className="mt-3 rounded-xl border p-3"
          style={{
            backgroundColor: "var(--brand-black)",
            borderColor: "var(--brand-border)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`qty-${product.id}`}
              className="text-xs font-semibold"
              style={{ color: "var(--brand-muted)" }}
            >
              Quantité ({purchaseMode === "gros" ? `min. ${minWholesale}` : "min. 1"}) :
            </label>
            <input
              id={`qty-${product.id}`}
              type="number"
              min={purchaseMode === "gros" ? minWholesale : 1}
              step={1}
              value={qtyInputRaw}
              onKeyDown={(e) => {
                if (e.key === "-" || e.key === "e" || e.key === "E") {
                  e.preventDefault();
                }
              }}
              onChange={(e) => handleQuantityChange(e.target.value)}
              onBlur={handleQuantityBlur}
              className="w-24 rounded-lg border px-2.5 py-1 text-right text-sm font-bold outline-none"
              style={{
                backgroundColor: "var(--brand-surface)",
                borderColor: "var(--brand-orange)",
                color: "var(--brand-cream)",
              }}
            />
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {quickQuantities.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  onFocusProduct(product.id);
                  setQuantity(preset);
                  setQtyInputRaw(String(preset));
                }}
                className="rounded-md px-2 py-1 text-[11px] font-semibold transition"
                style={{
                  backgroundColor:
                    effectiveQuantity === preset
                      ? "rgba(232, 106, 23, 0.25)"
                      : "var(--brand-surface)",
                  border: "1px solid var(--brand-border)",
                  color:
                    effectiveQuantity === preset
                      ? "var(--brand-gold)"
                      : "var(--brand-muted)",
                }}
              >
                {preset === 1 ? "1 pièce" : `${preset} pcs`}
              </button>
            ))}
          </div>

          {purchaseMode === "gros" && sortedTiers.length > 0 && (
            <div
              className="mt-2.5 space-y-1 border-t pt-2 text-xs"
              style={{ borderColor: "var(--brand-border)" }}
            >
              <p
                className="font-semibold"
                style={{ color: "var(--brand-muted)" }}
              >
                Paliers dégressifs (Gros) :
              </p>
              {sortedTiers.map((tier) => {
                const isCurrent = activeTier?.minQuantity === tier.minQuantity;
                return (
                  <div
                    key={tier.minQuantity}
                    className="flex items-center justify-between rounded-md px-2 py-1"
                    style={{
                      backgroundColor: isCurrent
                        ? "rgba(232, 106, 23, 0.18)"
                        : "transparent",
                      border: isCurrent
                        ? "1px solid rgba(245, 158, 11, 0.45)"
                        : "1px solid transparent",
                    }}
                  >
                    <span
                      style={{
                        color: isCurrent
                          ? "var(--brand-cream)"
                          : "var(--brand-muted)",
                        fontWeight: isCurrent ? 700 : 400,
                      }}
                    >
                      Dès {tier.minQuantity} pcs
                    </span>
                    <span
                      className="font-bold"
                      style={{
                        color: isCurrent
                          ? "var(--brand-orange)"
                          : "var(--brand-gold)",
                      }}
                    >
                      {Number(tier.unitPrice).toLocaleString("fr-FR")} DA / pc
                    </span>
                  </div>
                );
              })}

              {nextTier && (
                <p
                  className="pt-1 text-[11px]"
                  style={{ color: "var(--brand-gold)" }}
                >
                  Dès {nextTier.minQuantity} pcs :{" "}
                  <strong>
                    {Number(nextTier.unitPrice).toLocaleString("fr-FR")} DA
                  </strong>{" "}
                  / pc
                </p>
              )}
            </div>
          )}

          <div
            className="mt-3 flex items-baseline justify-between border-t pt-2"
            style={{ borderColor: "var(--brand-border)" }}
          >
            <div>
              <span
                className="block text-[11px]"
                style={{ color: "var(--brand-muted)" }}
              >
                Prix unitaire ({purchaseMode === "gros" ? "Gros" : "Détail"})
              </span>
              <span
                className="text-xs font-bold"
                style={{ color: "var(--brand-gold)" }}
              >
                {unitPrice.toLocaleString("fr-FR")} DA / pc
              </span>
            </div>
            <div className="text-right">
              <span
                className="block text-[11px]"
                style={{ color: "var(--brand-muted)" }}
              >
                Total estimé
              </span>
              <span
                className="text-base font-extrabold"
                style={{ color: "var(--brand-orange)" }}
              >
                {totalPrice.toLocaleString("fr-FR")} DA
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bouton Commander */}
      <button
        type="button"
        onClick={handleGoToCheckout}
        className="mt-4 w-full rounded-xl px-4 py-2.5 text-sm font-extrabold text-white transition hover:brightness-110"
        style={{
          background:
            "linear-gradient(135deg, var(--brand-orange), var(--brand-gold))",
        }}
      >
        Commander ({effectiveQuantity} pc{effectiveQuantity > 1 ? "s" : ""} ·{" "}
        {selectedSizes.join(", ")})
      </button>
    </article>
  );
}