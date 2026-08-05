import { type NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

const BUCKET = 'payment-proofs'

export async function GET(request: NextRequest) {
  try {
    // Accept both ?filepath= and ?pathname= for backwards compatibility
    const filepath =
      request.nextUrl.searchParams.get('filepath') ||
      request.nextUrl.searchParams.get('pathname')

    if (!filepath) {
      return NextResponse.json({ error: 'Missing filepath param' }, { status: 400 })
    }

    console.log('[file] Requested filepath:', filepath)

    const supabase = createAdminClient()

    // If already a full Supabase signed/public URL — generate a fresh signed URL
    // from the path embedded in it, to avoid expired tokens
    let storagePath = filepath

    if (filepath.startsWith('http')) {
      // Extract path after /object/sign/<bucket>/ or /object/public/<bucket>/
      const match = filepath.match(/\/object\/(?:sign|public)\/[^/]+\/(.+?)(?:\?|$)/)
      if (match) {
        storagePath = match[1]
        console.log('[file] Extracted path from URL:', storagePath)
      } else {
        // Unknown full URL — redirect directly
        console.log('[file] Unknown full URL, redirecting directly')
        return NextResponse.redirect(filepath)
      }
    }

    // Generate a fresh signed URL valid for 1 hour
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(storagePath, 60 * 60)

    if (error || !data?.signedUrl) {
      console.error('[file] Error creating signed URL for path:', storagePath, error?.message)
      return new NextResponse('Comprobante no encontrado', { status: 404 })
    }

    console.log('[file] Redirecting to fresh signed URL for:', storagePath)
    return NextResponse.redirect(data.signedUrl)
  } catch (err) {
    console.error('[file] Unexpected error:', err)
    return NextResponse.json({ error: 'Error al servir el archivo' }, { status: 500 })
  }
}
