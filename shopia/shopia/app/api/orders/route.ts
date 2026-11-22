import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const city = typeof body.city === "string" ? body.city.trim() : "";
    const address = typeof body.address === "string" ? body.address.trim() : "";
    const items = body.items;

    if (
      name.length < 2 || name.length > 100 ||
      !/^[0-9+() .-]{8,20}$/.test(phone) ||
      city.length < 2 || city.length > 100 ||
      address.length < 5 || address.length > 500
    ) {
      return NextResponse.json(
        { error: "Veuillez vérifier vos informations." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(items) ||
      items.length < 1 ||
      items.length > 50 ||
      items.some(
        (item) =>
          !Number.isSafeInteger(item?.id) ||
          item.id <= 0 ||
          !Number.isSafeInteger(item?.quantity) ||
          item.quantity <= 0 ||
          item.quantity > 100
      )
    ) {
      return NextResponse.json(
        { error: "Votre panier est invalide." },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase.rpc("place_order", {
      p_customer_name: name,
      p_phone: phone,
      p_city: city,
      p_address: address,
      p_items: items,
    });

    if (error) {
      console.error("Order RPC error:", error.message);
      return NextResponse.json(
        { error: "Commande impossible. Vérifiez le stock et réessayez." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      orderId: data.order_id,
      total: data.total,
    });
  } catch (error) {
    console.error("Order API error:", error);
    return NextResponse.json(
      { error: "Une erreur est survenue. Veuillez réessayer." },
      { status: 500 }
    );
  }
}
