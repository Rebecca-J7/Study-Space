import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 60

const BACKEND = process.env.STUDYSPACE_BACKEND

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string[] }> }) {
  const { slug: slugParam } = await params
  const slug = slugParam || []
  const path = '/' + slug.join('/')
  const backend =
    BACKEND || (process.env.NODE_ENV === 'development' ? 'http://localhost:8001' : null)

  if (!backend) {
    return NextResponse.json(
      {
        error: 'Backend is not configured',
        details: 'Set STUDYSPACE_BACKEND to the deployed backend URL in the Vercel project settings.',
      },
      { status: 503 },
    )
  }

  const backendUrl = `${backend}${path}`

  const body = await req.text()
  const headers: Record<string, string> = {}
  req.headers.forEach((value, key) => {
    headers[key] = value as string
  })

  try {
    const res = await fetch(backendUrl, {
      method: 'POST',
      headers: {
        ...headers,
        'content-type': headers['content-type'] || 'application/json',
      },
      body,
    })

    const text = await res.text()
    return new NextResponse(text, { status: res.status })
  } catch (err) {
    return new NextResponse(JSON.stringify({ error: 'Proxy error', details: String(err) }), { status: 500 })
  }
}