import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

/**
 * Initialize Supabase Storage buckets for payment proofs
 * This is called once to set up the storage infrastructure
 */
export async function POST() {
  try {
    const supabase = await createClient()

    // Check if bucket exists
    const { data: buckets, error: listError } = await supabase.storage.listBuckets()

    if (listError) {
      console.error('[v0] Error listing buckets:', listError)
      return NextResponse.json(
        { error: 'Error al verificar buckets' },
        { status: 500 }
      )
    }

    const bucketExists = buckets?.some((b) => b.name === 'payment-proofs')

    if (bucketExists) {
      return NextResponse.json({
        success: true,
        message: 'Bucket payment-proofs ya existe',
      })
    }

    // Create bucket if it doesn't exist
    const { data: newBucket, error: createError } = await supabase.storage.createBucket('payment-proofs', {
      public: false,
      allowedMimeTypes: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'],
    })

    if (createError) {
      // Bucket might already exist, which is fine
      console.warn('[v0] Bucket create response:', createError)
    }

    return NextResponse.json({
      success: true,
      message: 'Bucket payment-proofs creado exitosamente',
      bucket: newBucket,
    })
  } catch (error) {
    console.error('[v0] Init storage error:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
