import { NextRequest, NextResponse } from "next/server";

const CIRCLE_API_BASE_URL = "https://api.circle.com";
const ALLOWED_PATH_PREFIX = "/v1/stablecoinKits/";

async function proxyCircleRequest(req: NextRequest) {
  const kitKey = process.env.CIRCLE_KIT_KEY ?? process.env.KIT_KEY;
  const path = req.nextUrl.searchParams.get("path");

  if (!kitKey) {
    return NextResponse.json(
      { error: "CIRCLE_KIT_KEY não configurada no servidor." },
      { status: 500 }
    );
  }

  if (!path || !path.startsWith(ALLOWED_PATH_PREFIX)) {
    return NextResponse.json(
      { error: "Caminho da API Circle não permitido." },
      { status: 400 }
    );
  }

  const body = req.method === "GET" ? undefined : await req.text();
  const response = await fetch(`${CIRCLE_API_BASE_URL}${path}`, {
    method: req.method,
    headers: {
      "content-type": req.headers.get("content-type") ?? "application/json",
      authorization: `Bearer ${kitKey}`,
    },
    body,
  });

  const responseBody = await response.text();
  return new NextResponse(responseBody, {
    status: response.status,
    headers: {
      "content-type": response.headers.get("content-type") ?? "application/json",
    },
  });
}

export async function GET(req: NextRequest) {
  return proxyCircleRequest(req);
}

export async function POST(req: NextRequest) {
  return proxyCircleRequest(req);
}
