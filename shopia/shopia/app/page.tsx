
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  image_url: string | null;
};

type CartItem = {
  id: number;
  quantity: number;
};

export default function Home() {
  const router = useRouter();
  const [language, setLanguage] = useState<"fr" | "ar">("fr");
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [showCart, setShowCart] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartLoaded, setCartLoaded] = useState(false);
  const [message, setMessage] = useState("");
  const isArabic = language === "ar";

  const t = {
    subtitle: isArabic ? "متجرك الإلكتروني" : "Votre boutique en ligne",
    home: isArabic ? "الرئيسية" : "Accueil",
    cart: isArabic ? "سلة التسوق" : "Mon panier",
    hero: isArabic ? "اكتشف منتجاتنا المميزة" : "Découvrez nos produits",
    heroText: isArabic
      ? "منتجات متنوعة، جودة مميزة، وتوصيل إلى جميع أنحاء المغرب."
      : "Des produits variés, une qualité remarquable et une livraison partout au Maroc.",
    shop: isArabic ? "اكتشف المنتجات" : "Découvrir les produits",
    catalog: isArabic ? "منتجاتنا" : "Nos produits",
    search: isArabic ? "ابحث عن منتج..." : "Rechercher un produit...",
    add: isArabic ? "أضف إلى السلة" : "Ajouter au panier",
    empty: isArabic ? "سلتك فارغة حالياً" : "Votre panier est vide",
    total: isArabic ? "المجموع" : "Total",
    remove: isArabic ? "حذف" : "Supprimer",
    continue: isArabic ? "مواصلة التسوق" : "Continuer mes achats",
    checkout: isArabic ? "إتمام الطلب" : "Commander",
    footer: isArabic ? "جميع الحقوق محفوظة" : "Tous droits réservés",
    count: isArabic ? "منتج" : "article(s)",
    loading: isArabic ? "جاري تحميل المنتجات..." : "Chargement des produits...",
    noProducts: isArabic ? "لا توجد منتجات حالياً" : "Aucun produit disponible",
    noResults: isArabic ? "لم يتم العثور على المنتج" : "Aucun résultat trouvé",
    stock: isArabic ? "المخزون" : "Stock",
    available: isArabic ? "متوفر" : "Disponible",
    unavailable: isArabic ? "غير متوفر" : "Indisponible",
    stockLimit: isArabic
      ? "لا توجد كمية إضافية متوفرة في المخزون."
      : "La quantité maximale disponible est atteinte.",
    loadError: isArabic
      ? "تعذر تحميل المنتجات من قاعدة البيانات."
      : "Impossible de charger les produits depuis la base de données.",
    retry: isArabic ? "إعادة المحاولة" : "Réessayer",
    added: isArabic ? "تمت إضافة المنتج إلى السلة" : "Produit ajouté au panier",
    currency: "DH",
  };

  const loadProducts = async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, category, price, stock, image_url")
        .order("id", { ascending: true });

      if (error) throw error;

      const formattedProducts: Product[] = (data ?? []).map((item) => ({
        id: Number(item.id),
        name: item.name,
        category: item.category,
        price: Number(item.price),
        stock: Number(item.stock),
        image_url: item.image_url,
      }));

      setProducts(formattedProducts);
    } catch (err) {
      console.error("Erreur Supabase:", err);
      setError(t.loadError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => { void loadProducts(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const savedCart = localStorage.getItem("shopia-cart");
        if (savedCart) {
          const parsed = JSON.parse(savedCart) as CartItem[];
          if (Array.isArray(parsed)) setCart(parsed);
        }
      } catch (err) {
        console.error("Erreur panier:", err);
      } finally {
        setCartLoaded(true);
      }
    });
  }, []);

  useEffect(() => {
    if (cartLoaded) {
      localStorage.setItem("shopia-cart", JSON.stringify(cart));
    }
  }, [cart, cartLoaded]);

  useEffect(() => {
    if (!message) return;
    const timeout = window.setTimeout(() => setMessage(""), 2500);
    return () => window.clearTimeout(timeout);
  }, [message]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return products;
    return products.filter(
      (product) =>
        product.name.toLocaleLowerCase().includes(term) ||
        product.category.toLocaleLowerCase().includes(term)
    );
  }, [products, search]);

  const cartProducts = useMemo(
    () =>
      cart
        .map((item) => {
          const product = products.find((p) => p.id === item.id);
          return product ? { ...product, quantity: item.quantity } : null;
        })
        .filter(
          (item): item is Product & { quantity: number } => item !== null
        ),
    [cart, products]
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cartProducts.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  function getProductImage(category: string) {
    const value = category.toLocaleLowerCase();
    if (value.includes("parfum") || value.includes("عطر")) return "🌸";
    if (value.includes("cosm") || value.includes("beaut") || value.includes("جم")) return "🧴";
    if (value.includes("access") || value.includes("إكس")) return "💍";
    if (value.includes("phone") || value.includes("télé") || value.includes("هاتف")) return "🎧";
    if (value.includes("vêtement") || value.includes("ملابس")) return "👕";
    return "🛍️";
  }

  function addToCart(product: Product) {
    if (product.stock <= 0) return;

    const currentQuantity =
      cart.find((item) => item.id === product.id)?.quantity ?? 0;

    if (currentQuantity >= product.stock) {
      setMessage(t.stockLimit);
      return;
    }

    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        return current.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...current, { id: product.id, quantity: 1 }];
    });
    setMessage(t.added);
  }

  function changeQuantity(productId: number, nextQuantity: number) {
    const product = products.find((item) => item.id === productId);
    if (!product) return;

    if (nextQuantity <= 0) {
      setCart((current) => current.filter((item) => item.id !== productId));
      return;
    }

    if (nextQuantity > product.stock) {
      setMessage(t.stockLimit);
      return;
    }

    setCart((current) =>
      current.map((item) =>
        item.id === productId ? { ...item, quantity: nextQuantity } : item
      )
    );
  }

  function removeFromCart(productId: number) {
    setCart((current) => current.filter((item) => item.id !== productId));
  }

  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      className="min-h-screen bg-slate-50 text-slate-800"
    >
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/95 shadow-sm backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="flex flex-col items-center leading-none text-indigo-700">
            <span className="text-2xl font-black tracking-tight sm:text-3xl">SHOPIA</span>
            <span className="mt-1 text-[10px] font-bold tracking-[0.35em] text-slate-500">SAKHI</span>
          </Link>
          <p className="hidden text-sm text-slate-500 sm:block">{t.subtitle}</p>
          <nav className="flex items-center gap-2">
            <a
              href="#accueil"
              className="hidden rounded-lg px-3 py-2 text-sm font-medium hover:bg-slate-100 sm:inline-block"
            >
              {t.home}
            </a>
            <button
              type="button"
              onClick={() => setLanguage(isArabic ? "fr" : "ar")}
              className="rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-slate-50"
            >
              {isArabic ? "Français" : "العربية"}
            </button>
            <button
              type="button"
              onClick={() => setShowCart(true)}
              className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {t.cart} ({cartCount})
            </button>
          </nav>
        </div>
      </header>

      <section
        id="accueil"
        className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-700 text-white"
      >
        <div className="mx-auto max-w-7xl px-6 py-20 text-center sm:py-28">
          <div className="mb-5 flex flex-col items-center leading-none">
            <span className="text-2xl font-black tracking-widest text-white">SHOPIA</span>
            <span className="mt-1 text-xs font-bold tracking-[0.4em] text-indigo-200">SAKHI</span>
          </div>
          <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-6xl">{t.hero}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-indigo-100 sm:text-lg">
            {t.heroText}
          </p>
          <a
            href="#produits"
            className="mt-8 inline-flex rounded-xl bg-white px-8 py-4 font-bold text-indigo-800 shadow-xl transition duration-200 hover:-translate-y-1 hover:bg-indigo-50"
          >
            {t.shop}
          </a>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-6 sm:grid-cols-3 sm:px-6">
          <div className="flex items-center justify-center gap-3 rounded-2xl bg-slate-50 p-4">
            <span className="text-2xl">🚚</span>
            <span className="text-sm font-bold text-slate-700">
              {isArabic ? "التوصيل في المغرب" : "Livraison au Maroc"}
            </span>
          </div>
          <div className="flex items-center justify-center gap-3 rounded-2xl bg-slate-50 p-4">
            <span className="text-2xl">💵</span>
            <span className="text-sm font-bold text-slate-700">
              {isArabic ? "الأداء عند الاستلام" : "Paiement à la livraison"}
            </span>
          </div>
          <div className="flex items-center justify-center gap-3 rounded-2xl bg-slate-50 p-4">
            <span className="text-2xl">🛍️</span>
            <span className="text-sm font-bold text-slate-700">
              {isArabic ? "طلب سهل وسريع" : "Commande simple et rapide"}
            </span>
          </div>
        </div>
      </section>

      <section id="produits" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-3xl font-extrabold">{t.catalog}</h2>
            <p className="mt-2 text-sm text-slate-500">
              {products.length} {t.count}
            </p>
          </div>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t.search}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:max-w-sm"
          />
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white p-12 text-center text-slate-500 shadow-sm">
            {t.loading}
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
            <p className="mb-4 text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => void loadProducts()}
              className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
            >
              {t.retry}
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center text-slate-500 shadow-sm">
            {t.noProducts}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center text-slate-500 shadow-sm">
            {t.noResults}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="group overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-sm transition duration-300 hover:-translate-y-1.5 hover:border-indigo-200 hover:shadow-xl"
              >
                <div className="h-56 overflow-hidden bg-gradient-to-br from-indigo-50 to-slate-100">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-7xl">
                      {getProductImage(product.category)}
                    </div>
                  )}
                </div>
                <div className="p-5 sm:p-6">
                  <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                    {product.category}
                  </p>
                  <h3 className="mt-2 min-h-12 text-lg font-bold">{product.name}</h3>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-xl font-extrabold text-slate-900">
                      {product.price.toLocaleString(isArabic ? "ar-MA" : "fr-FR")} DH
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        product.stock > 0 ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {product.stock > 0 ? t.available : t.unavailable}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {t.stock}: {product.stock}
                  </p>
                  <button
                    type="button"
                    onClick={() => addToCart(product)}
                    disabled={product.stock <= 0}
                    className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-3.5 font-bold text-white shadow-sm transition duration-200 hover:bg-indigo-700 hover:shadow-md disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {t.add}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="mt-12 bg-slate-900 px-6 py-8 text-center text-sm text-slate-300">
        © SHOPIA SAKHI — {t.footer}
      </footer>

      {message && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-xl">
          {message}
        </div>
      )}

      {showCart && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
          <button
            type="button"
            aria-label="Close cart"
            onClick={() => setShowCart(false)}
            className="absolute inset-0 cursor-default"
          />
          <aside className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b p-5">
              <h2 className="text-xl font-extrabold">{t.cart}</h2>
              <button
                type="button"
                onClick={() => setShowCart(false)}
                className="rounded-lg px-3 py-2 text-2xl leading-none hover:bg-slate-100"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {cartProducts.length === 0 ? (
              <div className="flex flex-1 items-center justify-center p-8 text-center text-slate-500">
                {t.empty}
              </div>
            ) : (
              <div className="flex-1 space-y-4 overflow-y-auto p-5">
                {cartProducts.map((item) => (
                  <div key={item.id} className="flex gap-4 border-b pb-4">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-indigo-50">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-3xl">
                          {getProductImage(item.category)}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-bold">{item.name}</h3>
                      <p className="mt-1 text-sm text-slate-500">
                        {item.price} DH
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => changeQuantity(item.id, item.quantity - 1)}
                          className="h-8 w-8 rounded-lg border hover:bg-slate-50"
                        >
                          −
                        </button>
                        <span className="min-w-6 text-center font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => changeQuantity(item.id, item.quantity + 1)}
                          disabled={item.quantity >= item.stock}
                          className="h-8 w-8 rounded-lg border hover:bg-slate-50 disabled:opacity-40"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="ms-auto text-sm font-semibold text-red-600 hover:underline"
                        >
                          {t.remove}
                        </button>
                      </div>
                    </div>
                    <p className="shrink-0 font-bold">
                      {(item.price * item.quantity).toLocaleString("fr-FR")} DH
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t p-5">
              <div className="mb-4 flex items-center justify-between text-lg font-extrabold">
                <span>{t.total}</span>
                <span>{cartTotal.toLocaleString("fr-FR")} DH</span>
              </div>
              <div className="grid gap-3">
                <button
                  type="button"
                  onClick={() => setShowCart(false)}
                  className="w-full rounded-xl border px-5 py-3 font-semibold hover:bg-slate-50"
                >
                  {t.continue}
                </button>
                <button
                  type="button"
                  disabled={cartProducts.length === 0}
                  onClick={() => router.push("/checkout")}
                  className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {t.checkout}
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
