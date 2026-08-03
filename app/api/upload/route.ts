import { createClient } from '@/lib/supabase/server'
import { type NextRequest, NextResponse } from 'next/server'

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp']
const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp']
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json(
        { error: 'No archivo proporcionado' },
        { status: 400 }
      )
    }

    // Validate MIME type
    const isValidMimeType = ALLOWED_TYPES.includes(file.type)
    const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'))
    const isValidExtension = ALLOWED_EXTENSIONS.includes(fileExtension)

    if (!isValidMimeType && !isValidExtension) {
      return NextResponse.json(
        { error: 'Formato no permitido. Solo JPG, PNG o WEBP.' },
        { status: 400 }
      )
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'El archivo es muy grande. Máximo 10 MB.' },
        { status: 400 }
      )
    }

    const supabase = await createClient()

    // Convert File to Buffer
    const buffer = await file.arrayBuffer()
    
    // Generate unique filename
    const timestamp = Date.now()
    const randomStr = Math.random().toString(36).substring(2, 8)
    const ext = fileExtension.replace('.', '')
    const filename = `${timestamp}-${randomStr}.${ext}`

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('payment-proofs')
      .upload(filename, buffer, {
        contentType: file.type || 'application/octet-stream',
        cacheControl: '3600',
        upsert: false,
      })

    if (error) {
      console.error('[v0] Supabase upload error:', error)
      return NextResponse.json(
        { error: 'Error al guardar el comprobante. Intenta de nuevo.' },
        { status: 500 }
      )
    }

    // Get public URL
    const { data: publicUrlData } = supabase.storage
      .from('payment-proofs')
      .getPublicUrl(data.path)

    return NextResponse.json({
      url: publicUrlData.publicUrl,
      path: data.path,
      filename: filename,
    })
  } catch (error) {
    console.error('[v0] Upload error:', error)
    return NextResponse.json(
      { error: 'Error al procesar tu comprobante. Por favor intenta de nuevo.' },
      { status: 500 }
    )
  }
}
