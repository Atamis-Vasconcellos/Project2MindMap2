import { NextRequest, NextResponse } from 'next/server';

/**
 * Proxy route for the graphify-runner mini-service.
 * The mini-service runs on port 3030 and handles repo cloning + Graphify execution.
 * This route forwards the request to avoid CORS issues and port exposure.
 */

const RUNNER_URL = 'http://localhost:3030/run';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const res = await fetch(RUNNER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: `Erro ao conectar ao graphify-runner: ${(e as Error).message}` },
      { status: 502 }
    );
  }
}
