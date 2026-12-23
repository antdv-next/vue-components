/**
 * Splits the children into slides of `rows` rows with `slidesPerRow` each.
 * `create` gets the index of the first child, which is the key of the slide.
 */
export function groupSlides<T, S>(
  children: T[],
  settings: Record<string, any>,
  create: (rows: { child: T, index: number }[][], start: number) => S,
): S[] {
  const { slidesPerRow = 1 } = settings
  const perRow = slidesPerRow || 1
  const perSlide = (settings.rows || 1) * perRow
  const slides: S[] = []
  for (let start = 0; start < children.length; start += perSlide) {
    const rows: { child: T, index: number }[][] = []
    for (let first = start; first < start + perSlide; first += perRow) {
      rows.push(children.slice(first, first + perRow).map((child, i) => ({ child, index: first + i })))
    }
    slides.push(create(rows, start))
  }
  return slides
}

/** The props of `InnerSlider`. Without enough slides to move, it only shows them. */
export function getInnerProps(settings: Record<string, any>, slides: any[]): Record<string, any> {
  return {
    ...settings,
    slides,
    unslick: slides.length <= settings.slidesToShow || settings.unslick,
  }
}
