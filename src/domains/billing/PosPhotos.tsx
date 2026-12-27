import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState } from 'react'

import { billingRpc, type BillingRef } from '@/core/data/billing'
import {
  fetchPosAttachments,
  removePosAttachment,
  uploadPosPhotos,
  validatePhotos,
  type PosAttachment,
} from '@/core/data/pos-attachments'
import { Button } from '@/core/ui/Button'

export function PhotoPicker({
  files,
  onChange,
  disabled = false,
  savedCount = 0,
}: {
  files: File[]
  onChange: (files: File[]) => void
  disabled?: boolean
  savedCount?: number
}) {
  const id = useId()
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-[var(--color-text)]">
        Attach photos (optional)
      </label>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={disabled || files.length + savedCount >= 3}
        aria-describedby={`${id}-help`}
        className="block w-full min-w-0 text-sm text-[var(--color-text)] file:mr-3 file:rounded-lg file:border file:border-[var(--color-border)] file:bg-white file:px-3 file:py-2 file:text-sm file:font-medium"
        onChange={(e) => {
          const added = Array.from(e.target.files ?? [])
          e.target.value = ''
          if (added.length === 0) return
          const invalid = validatePhotos(files, added, savedCount)
          setError(invalid)
          if (!invalid) onChange([...files, ...added])
        }}
      />
      <p id={`${id}-help`} className="text-xs text-[var(--color-text-muted)]">
        Up to 3 JPEG, PNG, or WebP photos, 5 MB each. Visible only to authorized staff.
      </p>
      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {files.length > 0 ? (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.lastModified}-${index}`}
              className="min-w-0 rounded-lg border border-[var(--color-border)] bg-white p-2"
            >
              <FilePreview file={file} />
              <p className="mt-1 truncate text-xs" title={file.name}>
                {file.name}
              </p>
              <Button
                variant="ghost"
                className="mt-1 w-full px-2"
                disabled={disabled}
                aria-label={`Remove selected photo ${file.name}`}
                onClick={() => {
                  setError(null)
                  onChange(files.filter((_, i) => i !== index))
                }}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

function FilePreview({ file }: { file: File }) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const next = URL.createObjectURL(file)
    if (ref.current) ref.current.src = next
    return () => URL.revokeObjectURL(next)
  }, [file])
  return (
    <img ref={ref} alt={`Preview of ${file.name}`} className="h-24 w-full rounded object-cover" />
  )
}

export function useBranchCapability(branchId: string | undefined, capability: string) {
  return useQuery({
    queryKey: ['billing', 'capability', branchId, capability],
    queryFn: async () =>
      Boolean(
        await billingRpc('branch_has_capability', {
          p_branch_id: branchId!,
          p_capability: capability,
        }),
      ),
    enabled: Boolean(branchId),
  })
}

export function SavedPhotos({
  target,
  branchId,
}: {
  target: BillingRef
  branchId: string
}) {
  const queryClient = useQueryClient()
  const pos = useBranchCapability(branchId, 'module.pos.use')
  const reports = useBranchCapability(branchId, 'reports.branch')
  const allowed = Boolean(pos.data || reports.data)
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ['pos-attachments', branchId, target.type, target.id],
    queryFn: () => fetchPosAttachments(target),
    enabled: allowed,
    refetchInterval: 240_000,
  })

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ['pos-attachments'] })
  }

  async function upload() {
    if (busy || files.length === 0) return
    setBusy(true)
    setError(null)
    try {
      const result = await uploadPosPhotos(target, files)
      setFiles(result.failed)
      if (result.errors.length) setError(result.errors.join(' '))
    } finally {
      setBusy(false)
      await refresh()
    }
  }

  async function remove(item: PosAttachment) {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const warning = await removePosAttachment(item)
      setError(warning)
      setRemoving(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not remove photo.')
    } finally {
      setBusy(false)
      await refresh()
    }
  }

  if (pos.error || reports.error) {
    return (
      <p role="alert" className="text-sm text-red-700">
        Could not check photo access: {(pos.error ?? reports.error)?.message}
      </p>
    )
  }
  if (!allowed) return null

  return (
    <section className="space-y-3 border-t border-[var(--color-border)] pt-4">
      <h3 className="text-sm font-semibold">Photos</h3>
      {query.isLoading ? (
        <p className="text-sm text-[var(--color-text-muted)]">Loading photos…</p>
      ) : query.error ? (
        <div role="alert" className="space-y-2 text-sm text-red-700">
          <p>{query.error.message}</p>
          <Button variant="secondary" onClick={() => void query.refetch()}>
            Retry photos
          </Button>
        </div>
      ) : query.data ? (
        <>
          {query.data.items.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">No photos attached.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {query.data.items.map((item, index) => (
                <li
                  key={item.id}
                  className="space-y-2 rounded-lg border border-[var(--color-border)] p-2"
                >
                  {item.status === 'pending' ? (
                    <p className="text-sm text-amber-900">Upload incomplete</p>
                  ) : item.url ? (
                    <a href={item.url} target="_blank" rel="noopener noreferrer">
                      <img
                        src={item.url}
                        alt={`Attached photo ${index + 1}`}
                        className="h-32 w-full rounded object-cover"
                      />
                    </a>
                  ) : (
                    <p className="text-sm text-red-700">Photo unavailable</p>
                  )}
                  {query.data.can_remove ||
                  (item.status === 'pending' && query.data.can_upload) ? (
                    removing === item.id ? (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="danger"
                          disabled={busy}
                          onClick={() => void remove(item)}
                        >
                          Confirm removal
                        </Button>
                        <Button
                          variant="secondary"
                          disabled={busy}
                          onClick={() => setRemoving(null)}
                        >
                          Keep photo
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="secondary"
                        className="w-full"
                        disabled={busy}
                        onClick={() => setRemoving(item.id)}
                      >
                        Remove photo
                      </Button>
                    )
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {query.data.can_upload && query.data.items.length < 3 ? (
            <>
              <PhotoPicker
                files={files}
                onChange={setFiles}
                disabled={busy}
                savedCount={query.data.items.length}
              />
              {files.length > 0 ? (
                <Button disabled={busy} onClick={() => void upload()}>
                  {busy ? 'Uploading…' : 'Upload photos'}
                </Button>
              ) : null}
            </>
          ) : null}
        </>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </section>
  )
}
