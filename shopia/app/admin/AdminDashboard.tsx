
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  image_url: string | null;
};

type ProductRow = {
  id: number | string;
  name: string;
  category: string;
  price: number | string;
  stock: number | string;
  image_url: string | null;
};

const supabase = createClient();

function formatProduct(item: ProductRow): Product {
  return {
    id: Number(item.id),
    name: item.name,
    category: item.category,
    price: Number(item.price),
    stock: Number(item.stock),
    image_url: item.image_url,
  };
}

export default function AdminDashboard() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  async function loadProducts() {
    setLoading(true);

    const { data, error } = await supabase
      .from("products")
      .select("id, name, category, price, stock, image_url")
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

  useEffect(() => {
    void loadProducts();
  }, []);

  function resetForm() {
    setName("");
    setCategory("");
    setPrice("");
    setStock("");
    setImageUrl("");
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

    setSaving(true);

    const productData = {
      name: name.trim(),
      category: category.trim(),
      price: numericPrice,
      stock: numericStock,
      image_url: imageUrl.trim() || null,
    };

    try {
      if (editingId !== null) {
        const { data, error } = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingId)
          .select("id, name, category, price, stock, image_url")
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
          .select("id, name, category, price, stock, image_url")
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
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteProduct(id: number) {
    if (!window.confirm("Voulez-vous vraiment supprimer ce produit ?")) {
      return;
    }

    setDeletingId(id);
    setMessage("");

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
            <h1 className="text-3xl font-bold">SHOPIA</h1>
            <p className="text-gray-300">Administration du magasin</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href="/"
              className="rounded-lg bg-indigo-600 px-5 py-3 hover:bg-indigo-700"
            >
              Voir la boutique
            </a>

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

            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Lien de l'image du produit"
              className="rounded-lg border p-3 sm:col-span-2"
            />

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
