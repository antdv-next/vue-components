interface IndeterminateOption {
  id: string
  loading: boolean
}

function getIndeterminateCircle({ id, loading }: IndeterminateOption) {
  if (!loading) {
    return {
      indeterminateStyleProps: {},
      indeterminateStyleAnimation: null,
    }
  }

  const animationName = `${id}-indeterminate-animate`

  return {
    indeterminateStyleProps: {
      transform: 'rotate(0deg)',
      animation: `${animationName} 1s linear infinite`,
    },
    // Content of a `<style>`
    indeterminateStyleAnimation: `@keyframes ${animationName} {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }`,
  }
}

export default getIndeterminateCircle
