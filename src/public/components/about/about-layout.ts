import { cn } from '@/lib/utils'

export const aboutSection = 'px-5 py-12 sm:px-8 sm:py-16 lg:px-16 lg:py-24 xl:px-20'
export const aboutContainer = 'mx-auto w-full max-w-[1400px]'

export function revealClass(revealed: boolean) {
  return cn(
    'transition duration-[600ms] ease-out motion-reduce:transition-none',
    revealed ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0',
    'motion-reduce:translate-y-0 motion-reduce:opacity-100',
  )
}