import * as React from 'react'
import { ImageCropper, type ImageCropExport } from '@/components/ui/image-cropper'
import type { PreviewProps } from '../preview'
import { report, simulate } from './shared'
export default function Preview(props: PreviewProps) {
  const v = props.config,
    urls = React.useRef<string[]>([]),
    aspects: Record<string, number | 'free' | 'original'> = {
      free: 'free',
      original: 'original',
      square: 1,
      landscape: 4 / 3,
      portrait: 3 / 4,
      wide: 16 / 9,
    }
  React.useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), [])
  return (
    <div className="w-full space-y-3">
      <p className="text-xs text-muted-foreground">
        Drag the crop grid or its handles to move and resize onto an object. Use the playground
        controls to change shape, aspect ratio, or 90° rotation.
      </p>
      <ImageCropper
        defaultImage={String(v.image)}
        defaultAspect={aspects[String(v.aspect)]}
        defaultRotation={Number(v.rotation ?? 0)}
        shape={v.shape as 'rectangle' | 'circle'}
        showGrid={!!v.grid}
        showControls={false}
        maxZoom={Number(v.maxZoom)}
        outputType={v.outputType as ImageCropExport['type']}
        quality={Number(v.quality) / 100}
        maxOutputSize={Number(v.maxSize)}
        disabled={!!v.disabled}
        onExport={(blob, details) =>
          report(props, 'crop-export', {
            size: blob.size,
            type: blob.type,
            area: details.area,
            rotation: details.rotation,
          })
        }
        onImageUpload={
          v.upload
            ? async (blob, { signal }) => {
                await simulate(signal, !!v.failure)
                const url = URL.createObjectURL(blob)
                urls.current.push(url)
                return url
              }
            : undefined
        }
        onUploaded={(url) => report(props, 'simulated-upload', url)}
      />
    </div>
  )
}
