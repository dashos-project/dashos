export const formCardClasses = "mx-auto flex w-full max-w-[1035px] min-w-0 flex-col gap-6 rounded-2xl border-[0.8px] border-neutral-blue bg-white p-4 shadow-[0_3px_10px_rgb(0_0_0_/_5%)] min-[768px]:rounded-[20px] min-[768px]:p-6 min-[1280px]:my-auto min-[1280px]:gap-[clamp(1rem,3.4dvh,2.25rem)] [@media(min-width:1280px)_and_(max-height:999px)]:gap-4 [@media(min-width:1280px)_and_(max-height:999px)]:p-5"

export const formFieldsPanelClasses = "@container/fields flex min-w-0 flex-col min-[768px]:rounded-2xl min-[768px]:border-[0.8px] min-[768px]:border-light-gray-badge min-[768px]:p-6 [@media(min-width:1280px)_and_(max-height:999px)]:p-5"

export const formPageClasses = "flex w-full min-w-0 flex-col gap-6 min-[1280px]:min-h-full min-[1280px]:gap-[clamp(1rem,4.5dvh,3rem)] [@media(min-width:1280px)_and_(max-height:999px)]:gap-4"

export const formPageTitleClasses = "m-0 text-2xl leading-[31px] font-semibold text-stratus-blue-primary min-[768px]:max-[1279px]:text-xl min-[768px]:max-[1279px]:leading-[26px] min-[1280px]:text-[22px]"

export const formDialogClasses = "flex min-h-0 min-w-0 flex-1 flex-col gap-6 [@media(min-width:1280px)_and_(max-height:999px)]:gap-4"

export const formDialogFieldsetClasses = "contents"

// Mesmo indicador das OS atrasadas da Home. A borda transparente do thumb afasta a barra dos campos e
// da borda do painel; a margem da trilha encurta a extensão, já que o tamanho do thumb é proporcional ao conteúdo.
export const formScrollbarClasses = "[&::-webkit-scrollbar]:w-4 [&::-webkit-scrollbar-track]:my-6 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border-x-[3px] [&::-webkit-scrollbar-thumb]:border-solid [&::-webkit-scrollbar-thumb]:border-transparent [&::-webkit-scrollbar-thumb]:bg-stratus-blue-primary [&::-webkit-scrollbar-thumb]:bg-clip-padding"

export const formDialogScrollClasses = `min-h-0 overflow-y-auto overscroll-contain max-[767px]:-m-1 max-[767px]:p-1 ${formScrollbarClasses}`
