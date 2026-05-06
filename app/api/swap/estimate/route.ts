import { NextRequest, NextResponse } from "next/server";

export async function POST(_req: NextRequest) {
  return NextResponse.json(
    {
      error:
        "Estimativa pelo backend foi desativada. Use o fluxo client-side com a carteira conectada.",
    },
    { status: 410 }
  );
}
