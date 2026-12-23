import Image from './Image.vue'
import PreviewGroup from './PreviewGroup.vue'

export type {
  CoverConfig,
  ImageProps,
  ImgInfo,
  PreviewConfig,
  PreviewGroupProps,
  SemanticName,
} from './interface'

export { PreviewGroup }

type ImageType = typeof Image & {
  PreviewGroup: typeof PreviewGroup
}

const ExportImage = Image as ImageType
ExportImage.PreviewGroup = PreviewGroup

export default ExportImage
