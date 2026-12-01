import { cn } from "../../lib/utils"

const actionClasses = "inline-flex h-11 min-w-[127px] cursor-pointer items-center justify-center gap-1.5 rounded-[8px] px-4 text-base leading-[normal] font-bold no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary max-[479px]:min-w-0 max-[479px]:flex-1 min-[768px]:h-10"

export const secondaryActionClasses = cn(actionClasses, "border-[0.8px] border-stratus-blue-primary bg-transparent text-soft-black hover:bg-light-gray-primary")
export const quickCreateButtonClasses = "inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-[8px] bg-regal-blue-primary text-white transition-colors hover:bg-stratus-blue-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary disabled:cursor-not-allowed disabled:opacity-60 min-[768px]:size-[34px]"

export const primaryActionClasses =cn(actionClasses, "border-0 bg-stratus-blue-primary text-light-gray-primary hover:bg-regal-blue-primary aria-disabled:cursor-progress aria-disabled:hover:bg-stratus-blue-primary")
