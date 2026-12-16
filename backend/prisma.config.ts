import "dotenv/config";
import { definePrismaConfig } from "prisma/config";
import {
  defineConfig as postgres,
  prisma7Schema,
} from "@prisma/orm-postgres/config";

export default definePrismaConfig({
  orm: postgres({
    contract: prisma7Schema("prisma/schema.prisma"),
    db: {
      connection: process.env["DATABASE_URL"]!,
    },
  }),
});
