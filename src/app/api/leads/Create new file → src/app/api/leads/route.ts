import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const schema = z.object({
  nombre: z.string().min(2),
  telefono: z.string().min(8),
  correo: z.string().email().optional().or(z.literal('')),
  utmSource: z.string().optional(),
})

function withCors(res: NextResponse) {
  res.headers.set('Access-Control-Allow-Origin', '*')
  res.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.headers.set('Access-Control-Allow-Headers', 'Content-Type')
  return res
}

export async function OPTIONS() {
  return withCors(new NextResponse(null, { status: 204 }))
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const parsed = schema.safeParse(body)
  if (!parsed.success) return withCors(NextResponse.json({ success: false, error: 'Datos inválidos' }, { status: 400 }))
  const d = parsed.data
  try {
    const admin = await prisma.usuario.findFirst({ where: { rol: 'ADMIN', eliminadoEn: null } })
    await prisma.cliente.create({
      data: {
        nombre: d.nombre,
        telefono: d.telefono,
        correo: d.correo || null,
        origen: d.utmSource || 'Landing SCI',
        utmSource: d.utmSource || null,
        etapa: 'NUEVO',
        usuarioId: admin?.id,
      },
    })
    return withCors(NextResponse.json({ success: true }))
  } catch {
    return withCors(NextResponse.json({ success: false, error: 'No se pudo registrar' }, { status: 500 }))
  }
}
