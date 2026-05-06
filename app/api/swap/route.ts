import { NextRequest, NextResponse } from "next/server";

export async function POST(_req: NextRequest) {
  return NextResponse.json(
    {
      error:
        "Swap pelo backend foi desativado. Use o fluxo client-side para a carteira conectada assinar e pagar o gas.",
    },
    { status: 410 }
  );
}
