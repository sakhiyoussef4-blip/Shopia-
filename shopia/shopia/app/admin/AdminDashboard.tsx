
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase-browser";

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  image_url: string | null;
  video_url: string | null;
  video_type: string | null;
};

type OrderItem = {
  product_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
};

type Order = {
  id: number;
  customer_name: string;
  phone: string;
  city: string;
  address: string;
  total: number;
  status: string;
  created_at: string;
  items: OrderItem[];
};

const ORDER_STATUSES = [
  { value: "pending", label: "Nouvelle" },
  { value: "confirmed", label: "Confirmée" },
  { value: "preparing", label: "En préparation" },
  { value: "shipped", label: "Expédiée" },
  { value: "delivered", label: "Livrée" },
  { value: "cancelled", label: "Annulée" },
];

type ProductRow = {
  id: number | string;
  name: string;
  category: string;
  price: number | string;
  stock: number | string;
  image_url: string | null;
  video_url: string | null;
  video_type: string | null;
};

function formatProduct(item: ProductRow): Product {
  return {
    id: Number(item.id),
    name: item.name,
    category: item.category,
    price: Number(item.price),
    stock: Number(item.stock),
    image_url: item.image_url,
    video_url: item.video_url,
    video_type: item.video_type,
  };
}

export default function AdminDashboard() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [selectedVideo, setSelectedVideo] = useState<File | null>(null);
  const [existingVideoUrl, setExistingVideoUrl] = useState("");
  const [existingVideoType, setExistingVideoType] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  async function loadProducts(client: ReturnType<typeof createClient>) {
    setLoading(true);

    const { data, error } = await client
      .from("products")
      .select("id, name, category, price, stock, image_url, video_url, video_type")
      .order("id", { ascending: true });

    if (error) {
      setMessage("Erreur de chargement : " + error.message);
    } else {
      setProducts(
        (data ?? []).map((item) => formatProduct(item as ProductRow))
      );
    }

    setLoading(false);
  }

  async function loadOrders(client: ReturnType<typeof createClient>) {
    setOrdersLoading(true);

    const { data, error } = await client.rpc("admin_list_orders");

    if (error) {
      setMessage("Erreur de chargement des commandes : " + error.message);
    } else {
      setOrders((Array.isArray(data) ? data : []) as Order[]);
    }

    setOrdersLoading(false);
  }

  async function updateOrderStatus(orderId: number, status: string) {
    setUpdatingOrderId(orderId);
    setMessage("");

    const client = createClient();
    const { error } = await client.rpc("admin_update_order_status", {
      p_order_id: orderId,
      p_status: status,
    });

    if (error) {
      setMessage("Erreur de mise à jour : " + error.message);
    } else {
      setOrders((current) =>
        current.map((order) =>
          order.id === orderId ? { ...order, status } : order
        )
      );
      setMessage("Statut de la commande #" + orderId + " mis à jour.");
    }

    setUpdatingOrderId(null);
  }

  useEffect(() => {
    const client = createClient();
    queueMicrotask(() => {
      void loadProducts(client);
      void loadOrders(client);
    });
  }, []);

  useEffect(() => {
    if (!selectedImage) {
      setImagePreview("");
      return;
    }

    const preview = URL.createObjectURL(selectedImage);
    setImagePreview(preview);

    return () => URL.revokeObjectURL(preview);
  }, [selectedImage]);

  function resetForm() {
    setName("");
    setCategory("");
    setPrice("");
    setStock("");
    setImageUrl("");
    setSelectedImage(null);
    setVideoUrl("");
    setSelectedVideo(null);
    setExistingVideoUrl("");
    setExistingVideoType("");
    setEditingId(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!name.trim() || !category.trim() || !price || stock === "") {
      setMessage("Veuillez remplir tous les champs.");
      return;
    }

    const numericPrice = Number(price);
    const numericStock = Number(stock);

    if (
      !Number.isFinite(numericPrice) ||
      !Number.isInteger(numericStock) ||
      numericPrice <= 0 ||
      numericStock < 0
    ) {
      setMessage("Vérifiez le prix et le stock.");
      return;
    }

    const supabase = createClient();
    setSaving(true);

    let finalImageUrl = imageUrl.trim() || null;
    let finalVideoUrl: string | null = existingVideoUrl || null;
    let finalVideoType: string | null = existingVideoType || null;

    try {
      if (selectedImage) {
        const extension =
          selectedImage.type === "image/png"
            ? "png"
            : selectedImage.type === "image/webp"
              ? "webp"
              : "jpg";

        const filePath = `products/${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("shopia-products")
          .upload(filePath, selectedImage, {
            cacheControl: "3600",
            upsert: false,
            contentType: selectedImage.type,
          });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from("shopia-products")
          .getPublicUrl(filePath);

        finalImageUrl = publicUrlData.publicUrl;
      }

      if (selectedVideo) {
        if (selectedVideo.type !== "video/mp4") {
          throw new Error("Format accepté : MP4 uniquement.");
        }
        if (selectedVideo.size > 50 * 1024 * 1024) {
          throw new Error("La vidéo ne doit pas dépasser 50 Mo.");
        }

        const videoPath = `videos/${crypto.randomUUID()}.mp4`;

        const { error: videoUploadError } = await supabase.storage
          .from("shopia-videos")
          .upload(videoPath, selectedVideo, {
            cacheControl: "3600",
            upsert: false,
            contentType: "video/mp4",
          });

        if (videoUploadError) throw videoUploadError;

        const { data: videoPublicUrl } = supabase.storage
          .from("shopia-videos")
          .getPublicUrl(videoPath);

        finalVideoUrl = videoPublicUrl.publicUrl;
        finalVideoType = "mp4";
      } else if (videoUrl.trim()) {
        let parsedVideoUrl: URL;

        try {
          parsedVideoUrl = new URL(videoUrl.trim());
        } catch {
          throw new Error("Veuillez saisir un lien YouTube valide.");
        }

        const host = parsedVideoUrl.hostname.toLowerCase();

        if (![
          "youtube.com",
          "www.youtube.com",
          "m.youtube.com",
          "youtu.be",
          "www.youtu.be"
        ].includes(host)) {
          throw new Error("Le lien doit provenir de YouTube.");
        }

        finalVideoUrl = parsedVideoUrl.toString();
        finalVideoType = "youtube";
      }

      const productData = {
        name: name.trim(),
        category: category.trim(),
        price: numericPrice,
        stock: numericStock,
        image_url: finalImageUrl,
        video_url: finalVideoUrl,
        video_type: finalVideoType,
      };

      if (editingId !== null) {
        const { data, error } = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingId)
          .select("id, name, category, price, stock, image_url, video_url, video_type")
          .single();

        if (error) throw error;

        const updatedProduct = formatProduct(data as ProductRow);

        setProducts((current) =>
          current.map((product) =>
            product.id === editingId ? updatedProduct : product
          )
        );

        setMessage("Produit modifié avec succès !");
      } else {
        const { data, error } = await supabase
          .from("products")
          .insert(productData)
          .select("id, name, category, price, stock, image_url, video_url, video_type")
          .single();

        if (error) throw error;

        setProducts((current) => [
          ...current,
          formatProduct(data as ProductRow),
        ]);

        setMessage("Produit ajouté avec succès !");
      }

      resetForm();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? "Erreur : " + error.message
          : "Une erreur est survenue."
      );
    } finally {
      setSaving(false);
    }
  }

  function editProduct(product: Product) {
    setEditingId(product.id);
    setName(product.name);
    setCategory(product.category);
    setPrice(String(product.price));
    setStock(String(product.stock));
    setImageUrl(product.image_url ?? "");
    setSelectedImage(null);
    setVideoUrl(product.video_type === "youtube" ? product.video_url ?? "" : "");
    setSelectedVideo(null);
    setExistingVideoUrl(product.video_type === "mp4" ? product.video_url ?? "" : "");
    setExistingVideoType(product.video_type === "mp4" ? "mp4" : "");
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteProduct(id: number) {
    if (!window.confirm("Voulez-vous vraiment supprimer ce produit ?")) {
      return;
    }

    setDeletingId(id);
    setMessage("");

    const supabase = createClient();
    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage("Erreur de suppression : " + error.message);
    } else {
      setProducts((current) =>
        current.filter((product) => product.id !== id)
      );
      setMessage("Produit supprimé avec succès !");
    }

    setDeletingId(null);
  }

  async function handleLogout() {
    const supabase = createClient();
    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage("Erreur de déconnexion : " + error.message);
      setLoggingOut(false);
      return;
    }

    router.replace("/admin/login");
    router.refresh();
  }

  const totalStock = products.reduce(
    (total, product) => total + product.stock,
    0
  );

  const stockValue = products.reduce(
    (total, product) => total + product.price * product.stock,
    0
  );

  return (
    <main className="min-h-screen bg-gray-100 text-gray-800">
      <header className="bg-gray-900 px-6 py-6 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-col leading-none">
              <span className="text-3xl font-black">SHOPIA</span>
              <span className="mt-1 text-xs font-bold tracking-[0.35em] text-gray-300">SAKHI</span>
            </div>
            <p className="text-gray-300">Administration du magasin</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/"
              className="rounded-lg bg-indigo-600 px-5 py-3 hover:bg-indigo-700"
            >
              Voir la boutique
            </Link>

            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded-lg bg-red-600 px-5 py-3 hover:bg-red-700 disabled:opacity-50"
            >
              {loggingOut ? "Déconnexion..." : "Déconnexion"}
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-10">
        <h2 className="mb-8 text-3xl font-bold">Tableau de bord</h2>

        <div className="mb-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-gray-500">Produits</p>
            <p className="mt-3 text-3xl font-bold text-indigo-600">
              {products.length}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-gray-500">Stock total</p>
            <p className="mt-3 text-3xl font-bold text-green-600">
              {totalStock}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-gray-500">Valeur du stock</p>
            <p className="mt-3 text-3xl font-bold text-orange-600">
              {stockValue.toLocaleString("fr-FR")} DH
            </p>
          </div>
        </div>

        <section className="mb-10 overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-6">
            <div>
              <h3 className="text-2xl font-bold">Gestion des commandes</h3>
              <p className="mt-1 text-sm text-gray-500">
                {orders.length} commande(s) enregistrée(s)
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadOrders(createClient())}
              disabled={ordersLoading}
              className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              {ordersLoading ? "Chargement..." : "Actualiser"}
            </button>
          </div>

          {ordersLoading ? (
            <p className="p-6 text-gray-500">Chargement des commandes...</p>
          ) : orders.length === 0 ? (
            <p className="p-6 text-gray-500">Aucune commande pour le moment.</p>
          ) : (
            <div className="space-y-5 p-4 md:p-6">
              {orders.map((order) => (
                <article key={order.id} className="rounded-xl border border-gray-200 p-4 md:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h4 className="text-lg font-bold">
                        Commande #{order.id}
                      </h4>
                      <p className="mt-1 text-sm text-gray-500">
                        {new Date(order.created_at).toLocaleString("fr-FR")}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xl font-extrabold text-indigo-700">
                        {Number(order.total).toLocaleString("fr-FR")} DH
                      </p>
                      <p className="text-xs text-gray-500">Paiement à la livraison</p>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 rounded-lg bg-gray-50 p-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold uppercase text-gray-500">Client</p>
                      <p className="font-semibold">{order.customer_name}</p>
                      <p className="text-sm">{order.phone}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase text-gray-500">Adresse</p>
                      <p className="font-semibold">{order.city}</p>
                      <p className="text-sm">{order.address}</p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <p className="mb-2 font-semibold">Produits commandés</p>
                    <div className="space-y-2">
                      {(order.items ?? []).map((item, index) => (
                        <div
                          key={`${order.id}-${index}`}
                          className="flex flex-wrap justify-between gap-2 border-b pb-2 text-sm"
                        >
                          <span>
                            {item.product_name} × {item.quantity}
                          </span>
                          <span className="font-semibold">
                            {Number(item.line_total).toLocaleString("fr-FR")} DH
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <label className="text-sm font-semibold">
                      Statut de la commande
                    </label>
                    <select
                      value={order.status}
                      disabled={updatingOrderId === order.id}
                      onChange={(event) =>
                        void updateOrderStatus(order.id, event.target.value)
                      }
                      className="min-w-48 rounded-lg border border-gray-300 bg-white p-2 font-semibold disabled:opacity-50"
                    >
                      {ORDER_STATUSES.map((status) => (
                        <option key={status.value} value={status.value}>
                          {status.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  {updatingOrderId === order.id && (
                    <p className="mt-2 text-sm text-indigo-600">
                      Mise à jour du statut...
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="mb-10 rounded-2xl bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-2xl font-bold">
            {editingId !== null ? "Modifier un produit" : "Ajouter un produit"}
          </h3>

          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nom du produit"
              className="rounded-lg border p-3"
            />

            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Catégorie"
              className="rounded-lg border p-3"
            />

            <input
              type="number"
              min="0.01"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Prix en DH"
              className="rounded-lg border p-3"
            />

            <input
              type="number"
              min="0"
              step="1"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="Quantité en stock"
              className="rounded-lg border p-3"
            />

            <div className="sm:col-span-2">
              <label className="mb-2 block font-semibold">
                Choisir une photo depuis votre appareil
              </label>
              <input
                id="shopia-image-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  if (!file) {
                    setSelectedImage(null);
                    return;
                  }
                  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                    setMessage("Format accepté : JPG, PNG ou WEBP.");
                    e.target.value = "";
                    return;
                  }
                  if (file.size > 5 * 1024 * 1024) {
                    setMessage("La photo ne doit pas dépasser 5 Mo.");
                    e.target.value = "";
                    return;
                  }
                  setMessage("");
                  setSelectedImage(file);
                }}
                className="hidden"
              />
              <label
                htmlFor="shopia-image-upload"
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                📷 اختيار صورة من الجهاز
              </label>
              <p className="mt-2 text-sm text-gray-500">
                JPG, PNG ou WEBP — maximum 5 Mo
              </p>
              {(imagePreview || imageUrl) && (
                <img
                  src={imagePreview || imageUrl}
                  alt="Aperçu du produit"
                  className="mt-3 h-40 w-40 rounded-xl border object-cover"
                />
              )}
            </div>

            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Lien de l'image du produit"
              className="rounded-lg border p-3 sm:col-span-2"
            />

            <div className="sm:col-span-2 rounded-xl border border-gray-200 p-4">
              <h4 className="mb-3 font-semibold">Vidéo du produit (facultatif)</h4>

              <label className="mb-2 block font-medium">
                Télécharger une vidéo MP4
              </label>
              <input
                type="file"
                accept="video/mp4"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  if (!file) {
                    setSelectedVideo(null);
                    return;
                  }
                  if (file.type !== "video/mp4") {
                    setMessage("Format accepté : MP4 uniquement.");
                    e.target.value = "";
                    return;
                  }
                  if (file.size > 50 * 1024 * 1024) {
                    setMessage("La vidéo ne doit pas dépasser 50 Mo.");
                    e.target.value = "";
                    return;
                  }
                  setMessage("");
                  setSelectedVideo(file);
                }}
                className="w-full rounded-lg border p-3"
              />
              <p className="mt-1 text-sm text-gray-500">
                MP4 — maximum 50 Mo
              </p>

              <label className="mb-2 mt-4 block font-medium">
                Ou ajouter un lien YouTube
              </label>
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full rounded-lg border p-3"
              />

              {existingVideoUrl && (
                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                  <span className="text-green-700">
                    Une vidéo MP4 est déjà enregistrée.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setExistingVideoUrl("");
                      setExistingVideoType("");
                    }}
                    className="font-semibold text-red-600 hover:underline"
                  >
                    Retirer la vidéo actuelle
                  </button>
                </div>
              )}

              {selectedVideo && (
                <p className="mt-2 text-sm text-indigo-600">
                  Vidéo sélectionnée : {selectedVideo.name}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 sm:col-span-2"
            >
              {saving
                ? "Enregistrement..."
                : editingId !== null
                  ? "Enregistrer les modifications"
                  : "+ Ajouter le produit"}
            </button>

            {editingId !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg bg-gray-200 px-5 py-3 font-semibold sm:col-span-2"
              >
                Annuler la modification
              </button>
            )}
          </form>

          {message && (
            <p className="mt-4 font-medium text-indigo-600">{message}</p>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="border-b p-6">
            <h3 className="text-2xl font-bold">Gestion des produits</h3>
          </div>

          {loading ? (
            <p className="p-6 text-gray-500">Chargement des produits...</p>
          ) : products.length === 0 ? (
            <p className="p-6 text-gray-500">Aucun produit disponible.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="p-4">Image</th>
                    <th className="p-4">Produit</th>
                    <th className="p-4">Catégorie</th>
                    <th className="p-4">Prix</th>
                    <th className="p-4">Stock</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => (
                    <tr key={product.id} className="border-t">
                      <td className="p-4">
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="h-14 w-14 rounded-lg object-cover"
                          />
                        ) : (
                          <span className="text-gray-400">Sans image</span>
                        )}
                      </td>

                      <td className="p-4 font-semibold">{product.name}</td>
                      <td className="p-4">{product.category}</td>
                      <td className="p-4">{product.price} DH</td>
                      <td className="p-4">{product.stock}</td>

                      <td className="flex flex-wrap gap-3 p-4">
                        <button
                          onClick={() => editProduct(product)}
                          className="font-semibold text-indigo-600 hover:underline"
                        >
                          Modifier
                        </button>

                        <button
                          onClick={() => deleteProduct(product.id)}
                          disabled={deletingId === product.id}
                          className="font-semibold text-red-600 hover:underline disabled:opacity-50"
                        >
                          {deletingId === product.id
                            ? "Suppression..."
                            : "Supprimer"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
