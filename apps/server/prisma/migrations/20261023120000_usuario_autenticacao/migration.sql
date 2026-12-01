-- AlterTable
ALTER TABLE "tb_usuario" ADD COLUMN     "usu_token_versao" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "usu_trocar_senha" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "tb_usuario_token" ADD COLUMN     "tok_tentativas" INTEGER NOT NULL DEFAULT 0;
