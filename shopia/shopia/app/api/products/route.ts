import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawIds = searchParams.get("ids");

    if (!rawIds) {
      return NextResponse.json({ error: "IDs manquants." }, { status: 400 });
    }

    const ids = [...new Set(
      rawIds.split(",").map(Number).filter(
        (id) => Number.isSafeInteger(id) && id > 0
      )
    )];

    if (ids.length === 0 || ids.length > 50) {
      return NextResponse.json({ error: "IDs invalides." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("products")
      .select("id, name, category, price, stock, image_url")
      .in("id", ids);

    if (error) {
      console.error("Products API:", error.message);
      return NextResponse.json(
        { error: "Impossible de charger les produits." },
        { status: 500 }
      );
    }

    return NextResponse.json({ products: data ?? [] });
  } catch (error) {
    if (typeof error === "object" && error !== null && "digest" in error && error.digest === "NEXT_PRERENDER_INTERRUPTED") throw error;

    console.error("Products API error:", error);
    return NextResponse.json(
      { error: "Erreur serveur." },
      { status: 500 }
    );
  }
}
