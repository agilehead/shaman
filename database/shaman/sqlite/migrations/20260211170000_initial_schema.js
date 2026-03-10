/**
 * Initial schema for Shaman (SQLite)
 *
 * Shaman is a multi-tenant container job control-plane.
 *
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function up(knex) {
  await knex.schema.createTable("agent", (table) => {
    table.text("id").notNullable();
    table.text("tenant_id").notNullable();
    table.text("name").notNullable();
    table.text("description");
    table.text("email").notNullable();
    table.integer("created_at").notNullable();
    table.integer("updated_at").notNullable();

    table.primary(["id", "tenant_id"]);
    table.unique(["tenant_id", "email"]);

    table.index("tenant_id");
    table.index(["tenant_id", "email"]);
  });

  await knex.schema.createTable("agent_version", (table) => {
    table.text("id").notNullable();
    table.text("tenant_id").notNullable();
    table.text("agent_id").notNullable();
    table.text("version").notNullable();
    table.text("dockerfile").notNullable();
    table.text("job_spec").notNullable(); // JSON stored as TEXT
    table.integer("created_at").notNullable();

    table.primary(["id", "tenant_id"]);
    table.unique(["tenant_id", "agent_id", "version"]);

    table
      .foreign(["agent_id", "tenant_id"])
      .references(["id", "tenant_id"])
      .inTable("agent")
      .onDelete("CASCADE");

    table.index("tenant_id");
    table.index(["tenant_id", "agent_id"]);
  });

  await knex.schema.createTable("run", (table) => {
    table.text("id").notNullable();
    table.text("tenant_id").notNullable();
    table.text("agent_id").notNullable();
    table.text("agent_version_id").notNullable();
    table.text("status").notNullable(); // QUEUED | RUNNING | SUCCEEDED | FAILED | CANCELED
    table.text("source").notNullable(); // A2A | EMAIL | API | ...
    table.text("source_ref"); // optional correlation id (message-id, request id)
    table.text("input"); // JSON stored as TEXT
    table.text("created_by_user_id"); // Persona userId if available
    table.integer("created_at").notNullable();
    table.integer("started_at");
    table.integer("finished_at");
    table.integer("exit_code");
    table.text("error_message");

    table.primary(["id", "tenant_id"]);

    table
      .foreign(["agent_id", "tenant_id"])
      .references(["id", "tenant_id"])
      .inTable("agent")
      .onDelete("RESTRICT");

    table
      .foreign(["agent_version_id", "tenant_id"])
      .references(["id", "tenant_id"])
      .inTable("agent_version")
      .onDelete("RESTRICT");

    table.index("tenant_id");
    table.index(["tenant_id", "agent_id"]);
    table.index(["tenant_id", "status"]);
    table.index(["tenant_id", "created_at"]);
  });

  await knex.schema.createTable("artifact", (table) => {
    table.text("id").notNullable();
    table.text("tenant_id").notNullable();
    table.text("run_id").notNullable();
    table.text("name").notNullable();
    table.text("path").notNullable(); // relative path under SHAMAN_ARTIFACTS_DIR
    table.text("content_type");
    table.integer("size_bytes");
    table.integer("created_at").notNullable();

    table.primary(["id", "tenant_id"]);

    table
      .foreign(["run_id", "tenant_id"])
      .references(["id", "tenant_id"])
      .inTable("run")
      .onDelete("CASCADE");

    table.index("tenant_id");
    table.index(["tenant_id", "run_id"]);
  });
}

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export async function down(knex) {
  await knex.schema.dropTableIfExists("artifact");
  await knex.schema.dropTableIfExists("run");
  await knex.schema.dropTableIfExists("agent_version");
  await knex.schema.dropTableIfExists("agent");
}
