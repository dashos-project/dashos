import { prisma } from "../../../lib/prisma/prisma.js";
import { sugerirNumeroOs } from "./shared/numerar-os.js";

// código sugerido no formulário de criação; só é consumido quando a OS é criada
export async function proximoCodigoOsUseCase() {
    return sugerirNumeroOs(prisma);
}
