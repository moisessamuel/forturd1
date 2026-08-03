import { type NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

const BUCKET = 'payment-proofs'

export async function GET(request: NextRequest) {
  try {
    const filepath = request.nextUrl.searchParams.get('filepath')

    if (!filepath) {
      return NextResponse.json({ error: 'Missing filepath' }, { status: 400 })
    }

    console.log('[file] Requested filepath:', filepath)

    const supabase = createAdminClient()

    // If the stored value is already a full signed URL, redirect to it
    if (filepath.startsWith('http')) {
      return NextResponse.redirect(filepath)
    }

    // Generate a fresh signed URL (1 hour)
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(filepath, 60 * 60)

    if (error || !data) {
      console.error('[file] Error creating signed URL:', error?.message)
      return new NextResponse('Not found', { status: 404 })
    }

    console.log('[file] Redirecting to signed URL for:', filepath)
    return NextResponse.redirect(data.signedUrl)
  } catch (err) {
    console.error('[file] Unexpected error:', err)
    return NextResponse.json({ error: 'Failed to serve file' }, { status: 500 })
  }
}
