import { type NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

const BUCKET = 'payment-proofs'
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/heic', 'image/heif']
const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.heic', '.heif']
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      console.error('[upload] No file in request')
      return NextResponse.json({ error: 'No se recibió ningún archivo.' }, { status: 400 })
    }

    console.log('[upload] File received:', file.name, 'type:', file.type, 'size:', file.size)

    // Validate type by MIME or extension (Android may report blank MIME)
    const ext = file.name.toLowerCase().substring(file.name.lastIndexOf('.'))
    const validMime = ALLOWED_TYPES.includes(file.type)
    const validExt = ALLOWED_EXTENSIONS.includes(ext)

    if (!validMime && !validExt) {
      console.error('[upload] Invalid file type:', file.type, ext)
      return NextResponse.json({ error: 'Formato no permitido. Solo JPG, PNG, WEBP o HEIC.' }, { status: 400 })
    }

    if (file.size > MAX_FILE_SIZE) {
      console.error('[upload] File too large:', file.size)
      return NextResponse.json({ error: 'El archivo excede el tamaño máximo de 10 MB.' }, { status: 400 })
    }

    // Use service role key to bypass RLS on storage
    const supabase = createAdminClient()

    // Ensure bucket exists (create if not)
    const { data: buckets } = await supabase.storage.listBuckets()
    const bucketExists = buckets?.some((b) => b.name === BUCKET)
    if (!bucketExists) {
      console.log('[upload] Bucket not found, creating:', BUCKET)
      const { error: bucketError } = await supabase.storage.createBucket(BUCKET, {
        public: false,
        allowedMimeTypes: ALLOWED_TYPES,
        fileSizeLimit: MAX_FILE_SIZE,
      })
      if (bucketError) {
        console.error('[upload] Failed to create bucket:', bucketError.message)
      } else {
        console.log('[upload] Bucket created successfully')
      }
    }

    // Convert File to Buffer for upload
    const buffer = Buffer.from(await file.arrayBuffer())

    // Determine content type — fallback for HEIC or blank MIME on mobile
    const contentType = file.type || (ext === '.heic' || ext === '.heif' ? 'image/heic' : 'application/octet-stream')

    // Generate unique path
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 8)
    const cleanExt = ext.replace('.', '')
    const filename = `comprobantes/${timestamp}-${random}.${cleanExt}`

    console.log('[upload] Uploading to bucket:', BUCKET, 'path:', filename, 'contentType:', contentType)

    const { data, error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(filename, buffer, {
        contentType,
        cacheControl: '3600',
        upsert: false,
      })

    if (uploadError) {
      console.error('[upload] Supabase storage error:', uploadError.message, 'code:', uploadError)
      return NextResponse.json(
        { error: 'Error al guardar el comprobante. Intenta de nuevo.' },
        { status: 500 }
      )
    }

    console.log('[upload] Upload success. Path:', data.path)

    // Generate a signed URL valid for 1 year (admin panel access)
    const { data: signedData, error: signedError } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(data.path, 60 * 60 * 24 * 365)

    if (signedError) {
      console.error('[upload] Error creating signed URL:', signedError.message)
      // Return path as fallback — file is still saved
      return NextResponse.json({
        url: data.path,
        path: data.path,
        filename,
      })
    }

    console.log('[upload] Signed URL created successfully')

    return NextResponse.json({
      url: signedData.signedUrl,
      path: data.path,
      filename,
    })
  } catch (err) {
    console.error('[upload] Unexpected error:', err)
    return NextResponse.json(
      { error: 'Error al procesar el comprobante. Por favor intenta de nuevo.' },
      { status: 500 }
    )
  }
}
