import { createSchema } from "@tinqerjs/tinqer";
import type { DatabaseSchema as DatabaseSchemaType } from "./schema.js";

export type DatabaseSchema = DatabaseSchemaType;

export const schema = createSchema<DatabaseSchema>();
