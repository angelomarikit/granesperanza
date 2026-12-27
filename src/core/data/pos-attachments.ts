import { billingRpc, type BillingRef } from '@/core/data/billing'
import { getSupabase } from '@/core/supabase/client'

export const MAX_PHOTOS = 3
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export type PosAttachment = {
  id: string
  object_path: string
  mime_type: string
  created_at: string
  status: 'pending' | 'ready'
  url: string | null
}

export type PosAttachmentList = {
  can_upload: boolean
  can_remove: boolean
  items: PosAttachment[]
}

export function validatePhotos(existing: File[], added: File[], savedCount = 0): string | null {
  if (existing.length + added.length + savedCount > MAX_PHOTOS) {
    return 'You can attach up to 3 photos.'
  }
  for (const file of added) {
    if (!PHOTO_TYPES.includes(file.type)) return 'Choose JPEG, PNG, or WebP photos.'
    if (file.size < 1 || file.size > MAX_PHOTO_BYTES) {
      return 'Each photo must be larger than 0 bytes and no more than 5 MB.'
    }
  }
  return null
}

async function checkImageSignature(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
    (b, i) => bytes[i] === b,
  )
  const text = (start: number, end: number) =>
    String.fromCharCode(...bytes.slice(start, end))
  const webp = text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP'
  if (
    (file.type === 'image/jpeg' && jpeg) ||
    (file.type === 'image/png' && png) ||
    (file.type === 'image/webp' && webp)
  ) {
    return
  }
  throw new Error(`${file.name} is not a valid JPEG, PNG, or WebP image.`)
}

export async function uploadPosPhoto(ref: BillingRef, file: File) {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const invalid = validatePhotos([], [file])
  if (invalid) throw new Error(invalid)
  await checkImageSignature(file)

  const prepared = (await billingRpc('prepare_pos_attachment', {
    p_type: ref.type,
    p_id: ref.id,
    p_mime_type: file.type,
    p_size_bytes: file.size,
  })) as { id: string; object_path: string }

  try {
    const { error } = await supabase.storage
      .from('pos-attachments')
      .upload(prepared.object_path, file, { contentType: file.type, upsert: false })
    if (error) throw new Error(error.message)
    await billingRpc('complete_pos_attachment', { p_id: prepared.id })
  } catch (error) {
    // A lost response may still have completed the upload. Check before removing it.
    const current = await billingRpc('list_pos_attachments', {
      p_type: ref.type,
      p_id: ref.id,
    }).catch(() => null) as PosAttachmentList | null
    if (current?.items.some((item) => item.id === prepared.id && item.status === 'ready')) {
      return
    }
    if (current) {
      try {
        await billingRpc('remove_pos_attachment', { p_id: prepared.id })
        await supabase.storage.from('pos-attachments').remove([prepared.object_path])
      } catch {
        // The original upload error is reported to the user; pending entries remain removable.
      }
    }
    throw error
  }
}

export async function uploadPosPhotos(
  ref: BillingRef,
  files: File[],
): Promise<{ failed: File[]; errors: string[] }> {
  const failed: File[] = []
  const errors: string[] = []
  for (const file of files) {
    try {
      await uploadPosPhoto(ref, file)
    } catch (error) {
      failed.push(file)
      errors.push(`${file.name}: ${error instanceof Error ? error.message : 'Upload failed'}`)
    }
  }
  return { failed, errors }
}

export async function fetchPosAttachments(ref: BillingRef): Promise<PosAttachmentList> {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const data = (await billingRpc('list_pos_attachments', {
    p_type: ref.type,
    p_id: ref.id,
  })) as PosAttachmentList
  const ready = data.items.filter((item) => item.status === 'ready')
  if (ready.length === 0) return data
  const { data: signed, error } = await supabase.storage
    .from('pos-attachments')
    .createSignedUrls(
      ready.map((item) => item.object_path),
      300,
    )
  if (error) throw new Error(error.message)
  const urls = new Map((signed ?? []).map((item) => [item.path, item.signedUrl]))
  return {
    ...data,
    items: data.items.map((item) => ({
      ...item,
      url: urls.get(item.object_path) ?? null,
    })),
  }
}

export async function removePosAttachment(item: PosAttachment): Promise<string | null> {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  await billingRpc('remove_pos_attachment', { p_id: item.id })
  const { error } = await supabase.storage.from('pos-attachments').remove([item.object_path])
  return error
    ? 'The photo was removed from this record, but its stored file could not be deleted.'
    : null
}
