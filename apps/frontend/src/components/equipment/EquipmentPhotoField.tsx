import { CircleAlert, Upload, X } from "lucide-react"
import { useCallback, useRef, useState, type ChangeEvent, type DragEvent } from "react"
import { cn } from "../../lib/utils"
import { FieldShell } from "../ui/form-field"
import { PHOTO_ACCEPTED_TYPES, PHOTO_MAX_TOTAL_BYTES } from "./equipment-form-schema"

interface EquipmentPhotoFieldProps {
  id: string
  label: string
  files: File[]
  error?: string
  onChange: (files: File[]) => void
}

function formatFileSize(bytes: number) {
  const megabytes = bytes / (1024 * 1024)
  if (megabytes >= 1) return `${megabytes.toFixed(1).replace(".", ",")} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function totalSize(files: readonly File[]) {
  return files.reduce((sum, file) => sum + file.size, 0)
}

function isSameFile(a: File, b: File) {
  return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified
}

function plural(count: number, singular: string, pluralForm: string) {
  return count === 1 ? singular : pluralForm
}

const MAX_TOTAL_LABEL = formatFileSize(PHOTO_MAX_TOTAL_BYTES)

function PhotoThumbnail({ file }: { file: File }) {
  // URL criada e revogada pelo próprio <img>; com useMemo + efeito, o StrictMode revogaria a URL ainda em uso
  const attachPreview = useCallback((image: HTMLImageElement | null) => {
    if (!image) return
    const url = URL.createObjectURL(file)
    image.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  return <img alt="" className="aspect-[4/3] w-full rounded-md bg-light-gray-primary object-cover" ref={attachPreview} />
}

export function EquipmentPhotoField({ id, label, files, error, onChange }: EquipmentPhotoFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [notice, setNotice] = useState("")
  const usedBytes = totalSize(files)
  const usedRatio = Math.min(usedBytes / PHOTO_MAX_TOTAL_BYTES, 1)
  const hasFiles = files.length > 0

  const addFiles = (incoming: readonly File[]) => {
    const accepted: File[] = []
    let total = usedBytes
    let invalidType = 0
    let duplicated = 0
    let overLimit = 0

    for (const file of incoming) {
      if (!PHOTO_ACCEPTED_TYPES.includes(file.type)) invalidType += 1
      else if ([...files, ...accepted].some((current) => isSameFile(current, file))) duplicated += 1
      else if (total + file.size > PHOTO_MAX_TOTAL_BYTES) overLimit += 1
      else {
        accepted.push(file)
        total += file.size
      }
    }

    if (accepted.length > 0) onChange([...files, ...accepted])

    const messages = [
      overLimit > 0 && `${overLimit} ${plural(overLimit, "foto não foi adicionada porque ultrapassaria", "fotos não foram adicionadas porque ultrapassariam")} o limite total de ${MAX_TOTAL_LABEL}.`,
      invalidType > 0 && `${invalidType} ${plural(invalidType, "arquivo foi ignorado", "arquivos foram ignorados")}: envie apenas imagens JPG, JPEG ou PNG.`,
      duplicated > 0 && `${duplicated} ${plural(duplicated, "foto já estava", "fotos já estavam")} na galeria.`,
    ].filter(Boolean)
    setNotice(messages.join(" "))
  }

  const openPicker = () => inputRef.current?.click()

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = [...(event.target.files ?? [])]
    event.target.value = ""
    if (selected.length > 0) addFiles(selected)
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(true)
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
    setDragging(false)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    addFiles([...event.dataTransfer.files])
  }

  const removeFile = (target: File) => {
    onChange(files.filter((file) => file !== target))
    setNotice("")
    document.getElementById(id)?.focus()
  }

  const describedBy = [error && `${id}-error`, `${id}-usage`, notice && `${id}-notice`].filter(Boolean).join(" ")

  return (
    <FieldShell error={error} id={id} label={label}>
      <div
        className={cn(
          "flex min-w-0 cursor-pointer flex-col items-center justify-center gap-6 rounded-[10px] border-[0.8px] border-dashed border-neutral-blue px-4 py-6 text-center transition-colors duration-150 min-[768px]:gap-10 min-[768px]:p-10 [@media(min-width:1280px)_and_(max-height:999px)]:gap-5 [@media(min-width:1280px)_and_(max-height:999px)]:p-6",
          hasFiles && "gap-4 py-5 min-[768px]:gap-5 min-[768px]:p-6 [@media(min-width:1280px)_and_(max-height:999px)]:gap-4 [@media(min-width:1280px)_and_(max-height:999px)]:p-5",
          dragging && "border-regal-blue-primary bg-light-gray-primary",
          error && "border-danger-primary",
        )}
        data-dragging={dragging || undefined}
        onClick={openPicker}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <input accept={PHOTO_ACCEPTED_TYPES.join(",")} hidden multiple onChange={handleInputChange} ref={inputRef} type="file" />

        <button
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          className="inline-flex h-10 min-w-[132px] cursor-pointer items-center justify-center gap-1.5 rounded-[8px] bg-light-gray-badge px-4 text-base leading-[normal] font-bold text-stratus-blue-primary transition-colors hover:bg-neutral-blue/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"
          id={id}
          type="button"
        >
          <Upload aria-hidden="true" size={16} strokeWidth={2} />
          {hasFiles ? "Adicionar fotos" : "Anexar fotos"}
        </button>

        <div className="flex flex-col items-center gap-2.5 leading-[normal]">
          <p className="m-0 text-sm text-soft-black">Arraste ou clique para adicionar fotos/imagens do equipamento</p>
          <p className="m-0 text-base text-gray-primary">JPG, JPEG e PNG</p>
        </div>

        <div className="flex w-full max-w-[240px] flex-col items-center gap-1.5">
          <span
            className="inline-flex min-w-[84px] items-center justify-center rounded-full bg-light-gray-primary px-3 py-1 text-[13px] leading-[normal] font-semibold text-dark-gray-badge tabular-nums"
            id={`${id}-usage`}
          >
            {hasFiles ? `${formatFileSize(usedBytes)} de ${MAX_TOTAL_LABEL}` : `Até ${MAX_TOTAL_LABEL} no total`}
          </span>
          {hasFiles && (
            <span aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-light-gray-badge">
              <span
                className={cn("block h-full rounded-full bg-regal-blue-primary transition-[width] duration-300", usedRatio >= 0.9 && "bg-amber-primary-badge")}
                style={{ width: `${usedRatio * 100}%` }}
              />
            </span>
          )}
        </div>
      </div>

      <p aria-live="polite" className={cn("m-0 flex items-start gap-1.5 text-[13px] leading-[18px] text-amber-primary-badge", !notice && "sr-only")} id={`${id}-notice`}>
        {notice && <CircleAlert aria-hidden="true" className="mt-px size-3.5 flex-none" strokeWidth={2} />}
        <span className="min-w-0 [overflow-wrap:anywhere]">{notice}</span>
      </p>

      {hasFiles && (
        <ul aria-label={`${files.length} ${plural(files.length, "foto selecionada", "fotos selecionadas")}`} className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,136px),1fr))] gap-3 p-0">
          {files.map((file) => (
            <li className="flex min-w-0 flex-col gap-2 rounded-[8px] border-[0.8px] border-light-gray-badge bg-white p-2" key={`${file.name}-${file.size}-${file.lastModified}`}>
              <div className="relative">
                <PhotoThumbnail file={file} />
                <button
                  aria-label={`Remover ${file.name}`}
                  className="absolute top-1.5 right-1.5 inline-flex size-7 cursor-pointer items-center justify-center rounded-md bg-white/90 text-soft-black shadow-[0_1px_3px_rgb(0_0_0_/_16%)] transition-colors hover:bg-white hover:text-danger-primary focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-stratus-blue-primary"
                  onClick={() => removeFile(file)}
                  type="button"
                >
                  <X aria-hidden="true" size={16} />
                </button>
              </div>
              <div className="min-w-0 px-0.5">
                <p className="m-0 truncate text-[13px] leading-[18px] font-semibold text-soft-black" title={file.name}>{file.name}</p>
                <p className="m-0 text-xs leading-4 text-dark-gray-badge tabular-nums">{formatFileSize(file.size)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </FieldShell>
  )
}
