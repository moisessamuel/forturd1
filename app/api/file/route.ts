import { type NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const filepath = request.nextUrl.searchParams.get('filepath')

    if (!filepath) {
      return NextResponse.json({ error: 'Missing filepath' }, { status: 400 })
    }

    const supabase = await createClient()

    // Download file from Supabase Storage
    const { data, error } = await supabase.storage
      .from('payment-proofs')
      .download(filepath)

    if (error || !data) {
      console.error('[v0] Download error:', error)
      return new NextResponse('Not found', { status: 404 })
    }

    // Return file with proper headers
    return new NextResponse(data, {
      headers: {
        'Content-Type': data.type || 'application/octet-stream',
        'Content-Disposition': `inline; filename="${filepath}"`,
        'Cache-Control': 'public, max-age=3600',
      },
    })
  } catch (error) {
    console.error('[v0] Error serving file:', error)
    return NextResponse.json({ error: 'Failed to serve file' }, { status: 500 })
  }
}
