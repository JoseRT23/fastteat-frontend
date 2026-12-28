import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui'
import { apiService } from '../services/apiService'
import type { Business } from '../types'
import { MotionIcon } from 'motion-icons-react'

interface BusinessBrandingPageProps {
  businessId: string
}

// const parseMenuUrls = (value?: string | null) => {
//   if (!value) return []
//   try {
//     const parsed = JSON.parse(value)
//     return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
//   } catch {
//     return [value]
//   }
// }

const validateFile = (file: File, kind: 'logo' | 'banner' | 'menu') => {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return 'Solo se permiten imagenes JPEG, PNG o WebP.'
  }
  const maxBytes = kind === 'logo' ? 2 * 1024 * 1024 : 5 * 1024 * 1024
  if (file.size > maxBytes) {
    return `La imagen excede el limite de ${kind === 'logo' ? '2 MB' : '5 MB'}`
  }
  return null
}

export function BusinessBrandingPage({ businessId }: BusinessBrandingPageProps) {
  const navigate = useNavigate()
  const [business, setBusiness] = useState<Business | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState<string | null>(null)
  const [pendingFiles, setPendingFiles] = useState<{ logo: File | null; banner: File | null }>({
    logo: null,
    banner: null,
  })
  const [pendingPreviews, setPendingPreviews] = useState<{ logo: string | null; banner: string | null }>({
    logo: null,
    banner: null,
  })
  const [removedImages, setRemovedImages] = useState<{ logo: boolean; banner: boolean }>({
    logo: false,
    banner: false,
  })
  const previewUrlsRef = useRef<{ logo: string | null; banner: string | null }>({
    logo: null,
    banner: null,
  })

  useEffect(() => {
    apiService.getBusinessById(businessId)
      .then(setBusiness)
      .catch((requestError) => setError(requestError instanceof Error ? requestError.message : 'No se pudo cargar el negocio'))
  }, [businessId])

  useEffect(() => () => {
    if (previewUrlsRef.current.logo) URL.revokeObjectURL(previewUrlsRef.current.logo)
    if (previewUrlsRef.current.banner) URL.revokeObjectURL(previewUrlsRef.current.banner)
  }, [])

  const selectImage = (kind: 'logo' | 'banner', file: File) => {
    const validationError = validateFile(file, kind)
    if (validationError) {
      setError(validationError)
      return
    }
    setError(null)

    if (previewUrlsRef.current[kind]) URL.revokeObjectURL(previewUrlsRef.current[kind])
    const previewUrl = URL.createObjectURL(file)
    previewUrlsRef.current[kind] = previewUrl
    setPendingFiles((current) => ({ ...current, [kind]: file }))
    setPendingPreviews((current) => ({ ...current, [kind]: previewUrl }))
    setRemovedImages((current) => ({ ...current, [kind]: false }))
  }

  // const uploadMenu = async (page: number, file: File) => {
  //   const validationError = validateFile(file, 'menu')
  //   if (validationError) {
  //     setError(validationError)
  //     return
  //   }
  //   setError(null)
  //   setLoading(`menu-${page}`)
  //   try {
  //     await apiService.uploadMenuPage(businessId, page, file)
  //     const updated = await apiService.getBusinessById(businessId)
  //     setBusiness(updated)
  //   } catch (requestError) {
  //     setError(requestError instanceof Error ? requestError.message : 'No se pudo subir la carta')
  //   } finally {
  //     setLoading(null)
  //   }
  // }

  const removeImage = (kind: 'logo' | 'banner') => {
    setError(null)
    if (previewUrlsRef.current[kind]) {
      URL.revokeObjectURL(previewUrlsRef.current[kind])
      previewUrlsRef.current[kind] = null
    }
    setPendingFiles((current) => ({ ...current, [kind]: null }))
    setPendingPreviews((current) => ({ ...current, [kind]: null }))
    setRemovedImages((current) => ({ ...current, [kind]: true }))
  }

  const saveChanges = async () => {
    setError(null)
    setLoading('saving')

    try {
      for (const kind of ['logo', 'banner'] as const) {
        if (pendingFiles[kind]) {
          await apiService.uploadBusinessImage(businessId, kind, pendingFiles[kind]!)
        } else if (removedImages[kind]) {
          await apiService.deleteBusinessImage(businessId, kind)
        }
      }

      navigate('/business/dashboard')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'No se pudieron guardar los cambios')
      setLoading(null)
    }
  }

  // const menuUrls = parseMenuUrls(business?.menu_url)

  return (
    <section className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="space-y-2">
        {/* <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary-600">Personaliza tu negocio</span> */}
        <h1 className="text-3xl font-bold text-neutral-900">Personaliza tu negocio</h1>
        <p className="text- text-neutral-500">Completa la identidad de tu marca para que todos te reconozcan fácilmente en la plataforma.</p>
      </div>

      {error ? <p className="rounded-md bg-danger-50 px-3 py-2 text-sm text-danger-600" role="alert">{error}</p> : null}

      <div className="grid gap-4 md:grid-cols-2">
        {(['logo', 'banner'] as const).map((kind) => {
          const savedUrl = kind === 'logo' ? business?.logo_url : business?.banner_url
          const previewUrl = pendingPreviews[kind]
          const url = previewUrl || (!removedImages[kind] ? savedUrl : null)
          const inputId = `${kind}-image-upload`
          return (
            <article key={kind} className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <div className="flex gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-700">
                  <MotionIcon name="LucideImage" size={18} />
                </div>
                <div>
                  <h2 className="font-semibold text-neutral-900">{kind === 'logo' ? 'Logo de tu negocio' : 'Banner'}</h2>
                  <p className="mt-1 text-sm text-neutral-500">{kind === 'logo'
                    ? 'Sube la identidad de tu marca para que todos te reconozcan fácilmente'
                    : 'Da a conocer cómo luce tu negocio a los clientes, puede ser una foto del frente de tu negocio'}</p>
                  <div className="mt-2 flex items-center gap-2 text-xs text-neutral-500">
                    <MotionIcon name="LucideInfo" size={12} />
                    <p>Dimensiones recomendadas: {kind === 'logo' ? '512 x 512 px • máximo 2 MB' : '1600 x 600 px • máximo 5 MB'}</p>
                  </div>
                </div>
              </div>

              <label
                htmlFor={inputId}
                className={`group relative flex cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition-colors hover:border-neutral-400 hover:bg-neutral-50 ${
                  kind === 'logo' ? 'h-44' : 'h-44'
                } ${url ? 'border-neutral-200 bg-neutral-50' : 'border-neutral-300 bg-neutral-50/60'}`}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault()
                  const file = event.dataTransfer.files?.[0]
                  if (file) selectImage(kind, file)
                }}
              >
                {url ? (
                  <>
                    <img
                      className={kind === 'logo' ? 'h-36 w-36 rounded-xl object-cover shadow-sm' : 'h-full w-full object-cover'}
                      src={url}
                      alt={kind === 'logo' ? 'Vista previa del logo' : 'Vista previa del banner'}
                    />
                    {pendingPreviews[kind] ? (
                      <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-neutral-900/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                        Nueva imagen
                      </span>
                    ) : null}
                  </>
                ) : (
                  <div className="px-6 text-center">
                    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-neutral-600 shadow-sm ring-1 ring-neutral-200">
                      <MotionIcon name="LucideUpload" size={20} />
                    </div>
                    <p className="text-sm font-semibold text-neutral-800">Selecciona una imagen</p>
                    <p className="mt-1 text-xs text-neutral-500">JPEG, PNG o WebP</p>
                  </div>
                )}
              </label>

              <input
                id={inputId}
                className="sr-only"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) selectImage(kind, file)
                  event.target.value = ''
                }}
              />

              <div className="flex items-center justify-between gap-3">
                <label htmlFor={inputId} className="cursor-pointer text-sm font-semibold text-neutral-700 underline-offset-4 hover:text-neutral-950 hover:underline">
                  {url ? 'Cambiar imagen' : 'Seleccionar imagen'}
                </label>
                {url ? (
                  <Button type="button" variant="secondary" size="sm" onClick={() => removeImage(kind)} disabled={loading === 'saving'}>
                    Eliminar
                  </Button>
                ) : null}
              </div>
            </article>
          )
        })}
      </div>

      {/* <article className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5">
        <div>
          <h2 className="font-semibold text-neutral-900">Carta del negocio</h2>
          <p className="text-sm text-neutral-500">Hasta 3 paginas, ancho recomendado 1200 px y maximo 5 MB por pagina.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((page) => {
            const url = menuUrls[page - 1]
            return (
              <div key={page} className="space-y-3 rounded-lg border border-neutral-100 p-3">
                <p className="text-sm font-semibold text-neutral-700">Pagina {page}</p>
                {url ? <img className="h-48 w-full rounded-md object-cover" src={url} alt={`Pagina ${page} de la carta`} /> : null}
                <input
                  className="block w-full text-sm"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) void uploadMenu(page, file)
                    event.target.value = ''
                  }}
                />
                {url ? (
                  <Button type="button" variant="secondary" size="sm" onClick={() => void removeImage('menu', page)} disabled={loading === `menu-${page}`}>
                    Eliminar
                  </Button>
                ) : null}
              </div>
            )
          })}
        </div>
      </article> */}

      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => navigate('/business/dashboard')}>Omitir por ahora</Button>
        <Button type="button" onClick={() => void saveChanges()} disabled={loading === 'saving'}>
          {loading === 'saving' ? 'Guardando...' : 'Guardar y completar'}
        </Button>
      </div>
    </section>
  )
}
