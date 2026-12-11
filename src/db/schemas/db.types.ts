import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { TransactionalAdapterDrizzleOrm } from "@nestjs-cls/transactional-adapter-drizzle-orm";
import * as schema from "./index.js";
import { defineRelations } from "drizzle-orm";

const relations = defineRelations(schema, (r) => ({}));

export type Db = NodePgDatabase<typeof relations>;
export type DrizzleTx = TransactionalAdapterDrizzleOrm<Db>;
