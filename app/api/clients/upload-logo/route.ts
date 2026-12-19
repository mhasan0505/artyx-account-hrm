import { auth } from '@/auth'
import fs from 'fs'
import { NextRequest, NextResponse } from 'next/server'
import path from 'path'

export const dynamic = 'force-dynamic'

const MAX_LOGO_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
  'image/gif',
])

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No logo file uploaded' }, { status: 400 })
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Please upload a PNG, JPG, WEBP, SVG, or GIF image' },
        { status: 400 }
      )
    }

    if (file.size > MAX_LOGO_SIZE) {
      return NextResponse.json(
        { error: 'Logo file size must be 5MB or smaller' },
        { status: 400 }
      )
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    const origName = file.name || 'logo'
    const ext = path.extname(origName) || '.png'
    const baseName = path
      .basename(origName, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40)
    const uniqueFilename = `client-logo-${Date.now()}-${baseName}${ext}`

    let fileUrl = ''

    // Attempt to save to public/uploads/clients/
    try {
      const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'clients')
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true })
      }
      const filePath = path.join(uploadDir, uniqueFilename)
      fs.writeFileSync(filePath, buffer)
      fileUrl = `/uploads/clients/${uniqueFilename}`
    } catch {
      // In read-only serverless environments, fallback to Base64 Data URL
      fileUrl = `data:${file.type};base64,${buffer.toString('base64')}`
    }

    return NextResponse.json({
      success: true,
      url: fileUrl,
      name: file.name,
      type: file.type,
      size: file.size,
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Logo upload failed'
    console.error('[API /api/clients/upload-logo] error:', error)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
