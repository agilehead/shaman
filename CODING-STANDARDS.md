# Coding Standards

This document outlines the coding standards and patterns used throughout the Shaman codebase. All contributors must follow these guidelines to maintain consistency and quality.

## Core Principles

### 1. Functional Programming First

**NO CLASSES** - Use functions and modules exclusively. The only acceptable use of classes is for Web Components when using WebJSX.

```typescript
// ✅ Good - Pure function with explicit dependencies
export async function createItem(
  db: Database,
  data: CreateItemData,
  userId: string,
): Promise<Result<Item>> {
  // Implementation
}

// ✅ Acceptable - Web Component class
export class ItemCard extends HTMLElement {
  connectedCallback() {
    this.render();
  }

  render() {
    applyDiff(this, <div>...</div>);
  }
}
customElements.define("item-card", ItemCard);

// ❌ Bad - Service class for stateless operations
export class ItemService {
  constructor(private db: Database) {}

  async createItem(data: CreateItemData): Promise<Item> {
    // This should be a function, not a class method
  }
}
```

### 2. Explicit Error Handling with Result Types

Use `Result<T>` for all operations that can fail. Never throw exceptions for expected errors.

```typescript
// Result type definition (in types.ts)
export type Result<T, E = Error> = { success: true; data: T } | { success: false; error: E };

// ✅ Good - Using Result type
export async function findUser(db: Database, userId: string): Promise<Result<User>> {
  try {
    const users = await executeSelect(
      db,
      schema,
      (q, p) =>
        q
          .from("user")
          .where((u) => u.id === p.userId)
          .select((u) => ({ ...u }))
          .take(1),
      { userId }
    );

    if (users.length === 0) {
      return {
        success: false,
        error: new Error("User not found"),
      };
    }

    return { success: true, data: users[0] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}

// ❌ Bad - Throwing exceptions
export async function findUser(db: Database, userId: string): Promise<User> {
  const users = await executeSelect(/* ... */);
  if (users.length === 0) throw new Error("User not found");
  return users[0];
}
```

### 3. Database Patterns with Tinqer

#### All SQL MUST use Tinqer

**CRITICAL**: Never write raw SQL. Always use Tinqer for type-safe queries.

```typescript
// ✅ Good - Tinqer query
import { createSchema, executeSelect, executeInsert } from "@tinqerjs/tinqer";
import { executeSqlite } from "@tinqerjs/tinqer-sqlite";

const schema = createSchema<DatabaseSchema>();

export async function createUser(db: Database, data: CreateUserData): Promise<Result<User>> {
  const result = await executeInsert(
    db,
    schema,
    (q, p) =>
      q
        .insertInto("user")
        .values({
          id: p.id,
          email: p.email,
          name: p.name,
          created_at: p.createdAt,
        })
        .returning((u) => ({ ...u })),
    {
      id: generateUUID(),
      email: data.email,
      name: data.name,
      createdAt: new Date().toISOString(),
    }
  );

  return { success: true, data: result };
}

// ❌ Bad - Raw SQL
export async function createUser(db: Database, data: CreateUserData): Promise<User> {
  return db.run(`INSERT INTO user (id, email, name) VALUES (?, ?, ?)`, [
    data.id,
    data.email,
    data.name,
  ]);
}
```

#### Raw SQL Exception: FTS and Special Cases

In rare cases where Tinqer cannot support a feature (e.g., FTS5), raw SQL is permitted with these rules:

1. **Must use named parameters** - Never use `?` positional placeholders
2. **Keep in dedicated repository** - Isolate raw SQL in its own module
3. **Document the exception** - Explain why Tinqer cannot be used

```typescript
// ✅ Good - Named parameters with raw SQL
db.prepare(
  `INSERT INTO item_fts(item_id, title, description) VALUES (:itemId, :title, :description)`
).run({ itemId, title, description });

db.prepare(`DELETE FROM item_fts WHERE item_id = :itemId`).run({ itemId });

db.prepare(`SELECT item_id FROM item_fts WHERE item_fts MATCH :query LIMIT :limit`).all({
  query: sanitized,
  limit,
});

// ❌ Bad - Positional placeholders
db.prepare(`INSERT INTO item_fts(item_id, title, description) VALUES (?, ?, ?)`).run(
  itemId,
  title,
  description
);
```

#### DbRow Types

All database types must exactly mirror the database schema with snake_case:

```typescript
// Database schema types (snake_case)
type UserDbRow = {
  id: string;
  email: string;
  name: string | null;
  verified: boolean;
  role: "user" | "mod" | "admin" | "root";
  created_at: string;
  updated_at: string;
};

type ItemDbRow = {
  id: string;
  seller_id: string;
  category_id: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  condition: "new" | "like_new" | "good" | "fair" | "poor";
  status: "draft" | "active" | "sold" | "cancelled";
  created_at: string;
  updated_at: string;
};

type AuctionDbRow = {
  id: string;
  item_id: string;
  start_price: number;
  current_price: number;
  buy_now_price: number | null;
  bid_increment: number;
  starts_at: string;
  ends_at: string;
  created_at: string;
};
```

#### Repository Pattern

Implement repositories as functional interfaces:

```typescript
// Repository interface
export type UserRepository = {
  findById: (id: string) => Promise<Result<User>>;
  findByEmail: (email: string) => Promise<Result<User>>;
  create: (data: CreateUserData) => Promise<Result<User>>;
  update: (id: string, data: UpdateUserData) => Promise<Result<User>>;
  delete: (id: string) => Promise<Result<void>>;
};

// Repository implementation
export function createUserRepository(db: Database): UserRepository {
  const schema = createSchema<DatabaseSchema>();

  return {
    findById: async (id) => {
      const users = await executeSelect(
        db,
        schema,
        (q, p) =>
          q
            .from("user")
            .where((u) => u.id === p.id)
            .select((u) => ({ ...u }))
            .take(1),
        { id }
      );

      return users.length > 0
        ? { success: true, data: mapUserFromDb(users[0]) }
        : { success: false, error: new Error("User not found") };
    },
    // ... other methods
  };
}
```

### 4. Module Structure

#### Imports

All imports MUST include the `.js` extension:

```typescript
// ✅ Good
import { createUserRepository } from "./repositories/user.js";
import { authenticate } from "./middleware/auth.js";
import type { Result } from "./types.js";

// ❌ Bad
import { createUserRepository } from "./repositories/user";
import { authenticate } from "./middleware/auth";
```

#### Exports

Use named exports exclusively:

```typescript
// ✅ Good
export function createItem() { ... }
export function updateItem() { ... }
export type Item = { ... };

// ❌ Bad
export default class ItemService { ... }
```

### 5. Naming Conventions

#### General Rules

- **Functions**: camelCase (`createItem`, `checkPermission`, `sendMessage`)
- **Types/Interfaces**: PascalCase (`User`, `Item`, `Auction`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_BIDS`, `DEFAULT_CURRENCY`)
- **Files**: kebab-case (`create-item.ts`, `user-repository.ts`)
- **Database**: snake_case tables and columns (`user`, `created_at`, `item_id`)

#### Database Naming

- **Tables**: singular, lowercase (`user`, `item`, `auction`, `message`)
- **Columns**: snake_case (`user_id`, `created_at`, `buy_now_price`)
- **Foreign Keys**: `{table}_id` (`seller_id`, `item_id`, `bidder_id`)

### 6. TypeScript Guidelines

#### Strict Mode

Always use TypeScript strict mode:

```json
{
  "compilerOptions": {
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "exactOptionalPropertyTypes": true
  }
}
```

#### Type vs Interface

Prefer `type` over `interface`:

```typescript
// ✅ Good - Using type
type User = {
  id: string;
  email: string;
  name: string | null;
  verified: boolean;
  role: UserRole;
};

type UserRole = "user" | "mod" | "admin" | "root";

// Use interface only for extensible contracts
interface DataLoader<T> {
  load(id: string): Promise<T>;
  loadMany(ids: string[]): Promise<T[]>;
}
```

#### Strict Equality Only

**CRITICAL**: Always use strict equality operators (`===` and `!==`). Never use loose equality (`==` or `!=`).

```typescript
// ✅ Good - Strict equality
if (value === null) { ... }
if (value !== undefined) { ... }
if (user !== null && user !== undefined) { ... }

// ❌ Bad - Loose equality (BANNED)
if (value == null) { ... }
if (value != undefined) { ... }
if (user != null) { ... }
```

When checking for both null and undefined, always use explicit checks:

```typescript
// ✅ Good - Explicit null and undefined checks
if (data.email !== null && data.email !== undefined) {
  // email is definitely defined
}

// For optional chaining fallbacks
const name = user?.name !== undefined ? user.name : "Anonymous";

// ❌ Bad - Using loose equality as shortcut
if (data.email != null) {
  // Avoid this pattern
}
```

#### Avoid `any`

Never use `any`. Use `unknown` if type is truly unknown:

```typescript
// ✅ Good
function parseJSON(content: string): unknown {
  try {
    return JSON.parse(content);
  } catch {
    return null;
  }
}

// ❌ Bad
function parseJSON(content: any): any {
  return JSON.parse(content);
}
```

### 7. Async/Await Pattern

Always use async/await instead of promises:

```typescript
// ✅ Good
export async function createAuction(
  repos: Repositories,
  itemId: string,
  data: CreateAuctionData
): Promise<Result<Auction>> {
  const itemResult = await repos.items.findById(itemId);
  if (!itemResult.success) {
    return itemResult;
  }

  const auctionResult = await repos.auctions.create({
    itemId,
    ...data,
  });

  return auctionResult;
}

// ❌ Bad - Promise chains
export function createAuction(
  repos: Repositories,
  itemId: string,
  data: CreateAuctionData
): Promise<Result<Auction>> {
  return repos.items.findById(itemId).then((itemResult) => {
    if (!itemResult.success) {
      return itemResult;
    }
    return repos.auctions.create({ itemId, ...data });
  });
}
```

### 8. GraphQL Resolver Patterns

```typescript
// ✅ Good - Proper error handling with Result types
export const itemResolver = {
  Query: {
    item: async (_: unknown, args: { id: string }, context: GraphQLContext) => {
      // Input validation
      const validation = itemIdSchema.safeParse(args.id);
      if (!validation.success) {
        throw new GraphQLError("Invalid item ID", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }

      // Execute business logic
      const result = await context.repos.items.findById(args.id);

      // Handle result
      if (!result.success) {
        throw new GraphQLError(result.error.message, {
          extensions: {
            code: "ITEM_NOT_FOUND",
            http: { status: 404 },
          },
        });
      }

      return result.data;
    },
  },

  Item: {
    seller: async (parent: Item, _: unknown, context: GraphQLContext) => {
      // Use DataLoader for batch loading
      return context.loaders.userById.load(parent.sellerId);
    },

    bids: async (parent: Item, _: unknown, context: GraphQLContext) => {
      return context.loaders.bidsByItemId.load(parent.id);
    },
  },
};
```

### 9. Documentation

Add JSDoc comments for exported functions:

```typescript
/**
 * Creates a new item listing in the marketplace.
 *
 * @param repos - Repository instances
 * @param userId - ID of the user creating the item
 * @param data - Item creation data
 * @returns Result containing the created item or an error
 */
export async function createItem(
  repos: Repositories,
  userId: string,
  data: CreateItemData
): Promise<Result<Item>> {
  // Implementation
}
```

### 10. Testing

```typescript
describe("Item Operations", () => {
  let db: Database;
  let repos: Repositories;
  let userId: string;

  beforeEach(async () => {
    db = await createTestDatabase();
    repos = createRepositories(db);
    const userResult = await repos.users.create({
      email: "test@example.com",
      name: "Test User",
    });
    if (!userResult.success) throw userResult.error;
    userId = userResult.data.id;
  });

  afterEach(async () => {
    await cleanupTestDatabase(db);
  });

  it("should create an item with auction", async () => {
    // Arrange
    const itemData = {
      title: "Test Item",
      description: "A test item",
      categoryId: "electronics",
      price: 100,
    };

    // Act
    const result = await createItem(repos, userId, itemData);

    // Assert
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("Test Item");
      expect(result.data.sellerId).toBe(userId);
    }
  });
});
```

### 11. Security Patterns

#### Input Validation

Always validate input with Zod:

```typescript
import { z } from "zod";

export const createItemSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(5000),
  categoryId: z.string().uuid(),
  price: z.number().positive().max(1000000),
  condition: z.enum(["new", "like_new", "good", "fair", "poor"]),
  images: z.array(z.string().url()).min(1).max(10),
});

export const paginationSchema = z.object({
  offset: z.number().min(0).default(0),
  limit: z.number().min(1).max(100).default(20),
});

// Use in resolvers
const validatedData = createItemSchema.parse(args.input);
```

#### Authentication & Authorization

```typescript
// ✅ Good - Check authentication and authorization
export async function updateItem(
  repos: Repositories,
  userId: string,
  itemId: string,
  data: UpdateItemData
): Promise<Result<Item>> {
  // Check if item exists
  const itemResult = await repos.items.findById(itemId);
  if (!itemResult.success) {
    return itemResult;
  }

  // Check ownership
  if (itemResult.data.sellerId !== userId) {
    return {
      success: false,
      error: new Error("Not authorized to update this item"),
    };
  }

  // Perform update
  return repos.items.update(itemId, data);
}
```

### 12. Performance Patterns

#### DataLoader for N+1 Prevention

```typescript
import DataLoader from "dataloader";

export function createLoaders(repos: Repositories) {
  return {
    userById: new DataLoader(async (userIds: readonly string[]) => {
      const result = await repos.users.findByIds([...userIds]);
      if (!result.success) throw result.error;

      const userMap = new Map(result.data.map((user) => [user.id, user]));

      return userIds.map((id) => userMap.get(id) || new Error(`User ${id} not found`));
    }),

    itemsBySellerId: new DataLoader(async (sellerIds: readonly string[]) => {
      const result = await repos.items.findBySellerIds([...sellerIds]);
      if (!result.success) throw result.error;

      const itemsBySeiller = new Map<string, Item[]>();
      result.data.forEach((item) => {
        const items = itemsBySeiller.get(item.sellerId) || [];
        items.push(item);
        itemsBySeiller.set(item.sellerId, items);
      });

      return sellerIds.map((id) => itemsBySeiller.get(id) || []);
    }),
  };
}
```

#### Pagination with Cursor

```typescript
// ✅ Good - Cursor-based pagination
export async function listItems(
  db: Database,
  cursor?: string,
  limit: number = 20
): Promise<Result<{ items: Item[]; nextCursor?: string }>> {
  const offset = cursor ? parseInt(Buffer.from(cursor, "base64").toString()) : 0;

  const items = await executeSelect(
    db,
    schema,
    (q, p) =>
      q
        .from("item")
        .where((i) => i.status === "active")
        .select((i) => ({ ...i }))
        .skip(p.offset)
        .take(p.limit + 1),
    { offset, limit: limit + 1 }
  );

  const hasMore = items.length > limit;
  if (hasMore) items.pop();

  const nextCursor = hasMore ? Buffer.from(String(offset + limit)).toString("base64") : undefined;

  return {
    success: true,
    data: {
      items: items.map(mapItemFromDb),
      nextCursor,
    },
  };
}
```

### 13. Logging & Audit Trail

```typescript
// ✅ Good - Comprehensive audit logging
export async function deleteItem(
  repos: Repositories,
  userId: string,
  itemId: string
): Promise<Result<void>> {
  // Get item for audit log
  const itemResult = await repos.items.findById(itemId);
  if (!itemResult.success) {
    return itemResult;
  }

  // Log the deletion with full record
  await repos.auditLog.create({
    action: "DELETE_ITEM",
    userId,
    resourceType: "item",
    resourceId: itemId,
    oldValue: itemResult.data,
    metadata: {
      reason: "User requested deletion",
      timestamp: new Date().toISOString(),
    },
  });

  // Perform hard delete
  return repos.items.delete(itemId);
}
```

## Code Review Checklist

Before submitting a PR, ensure:

- [ ] All functions use Result types for error handling
- [ ] No classes used (except Web Components)
- [ ] All imports include `.js` extension
- [ ] All database queries use Tinqer (no raw SQL)
- [ ] Repository pattern implemented for data access
- [ ] JSDoc comments for public functions
- [ ] Input validation with Zod
- [ ] No `any` types used
- [ ] Strict equality only (`===`/`!==`, never `==`/`!=`)
- [ ] DataLoaders used for nested GraphQL queries
- [ ] Tests included for new functionality
- [ ] Audit logging for data modifications
- [ ] No console.log statements (use logger)
