import { pgTable, text, serial, integer, boolean, timestamp, jsonb, check } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

// Users & Auth
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(), // Hashed
  role: text("role", { enum: ["admin", "staff"] }).notNull().default("staff"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Suppliers
export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  contactInfo: text("contact_info"),
  address: text("address"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Categories with Dynamic Fields
// customFields schema: [{ name: "Warranty", type: "date" }, { name: "Material", type: "text" }]
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  customFields: jsonb("custom_fields").$type<{ name: string; type: 'text' | 'number' | 'date' | 'dropdown'; options?: string[] }[]>().default([]),
  createdAt: timestamp("created_at").defaultNow(),
});

// Inventory Items
// attributes stores values for the category's custom fields: { "Warranty": "2025-12-01", "Material": "Cotton" }
export const items = pgTable("items", {
  id: serial("id").primaryKey(),
  sku: text("sku").notNull().unique(),
  name: text("name").notNull(),
  categoryId: integer("category_id").references(() => categories.id).notNull(),
  quantity: integer("quantity").notNull().default(0),
  reorderLevel: integer("reorder_level").notNull().default(10),
  unitPrice: text("unit_price").notNull().default("0"),
  supplierId: integer("supplier_id").references(() => suppliers.id),
  attributes: jsonb("attributes").default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Stock Movements
export const stockMovements = pgTable("stock_movements", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id").references(() => items.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  quantity: integer("quantity").notNull(), // Positive for IN, Negative for OUT usually, but we'll track type
  type: text("type", { enum: ["in", "out", "adjustment"] }).notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow(),
});

// === RELATIONS ===

export const categoriesRelations = relations(categories, ({ many }) => ({
  items: many(items),
}));

export const itemsRelations = relations(items, ({ one, many }) => ({
  category: one(categories, {
    fields: [items.categoryId],
    references: [categories.id],
  }),
  supplier: one(suppliers, {
    fields: [items.supplierId],
    references: [suppliers.id],
  }),
  movements: many(stockMovements),
}));

export const movementsRelations = relations(stockMovements, ({ one }) => ({
  item: one(items, {
    fields: [stockMovements.itemId],
    references: [items.id],
  }),
  user: one(users, {
    fields: [stockMovements.userId],
    references: [users.id],
  }),
}));

// === BASE SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertSupplierSchema = createInsertSchema(suppliers).omit({ id: true, createdAt: true });
export const insertCategorySchema = createInsertSchema(categories).omit({ id: true, createdAt: true });
export const insertItemSchema = createInsertSchema(items).omit({ id: true, createdAt: true, updatedAt: true });
export const insertMovementSchema = createInsertSchema(stockMovements).omit({ id: true, createdAt: true });

// === EXPLICIT API TYPES ===

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Category = typeof categories.$inferSelect;
export type InsertCategory = z.infer<typeof insertCategorySchema>;

export type Item = typeof items.$inferSelect;
// Helper to include category name in list response if needed, but standard Select is fine
export type ItemWithCategory = Item & { category: Category };

export type InsertItem = z.infer<typeof insertItemSchema>;

export type Supplier = typeof suppliers.$inferSelect;
export type InsertSupplier = z.infer<typeof insertSupplierSchema>;

export type StockMovement = typeof stockMovements.$inferSelect;
export type InsertStockMovement = z.infer<typeof insertMovementSchema>;

// Request Types
export type CreateItemRequest = InsertItem;
export type UpdateItemRequest = Partial<InsertItem>;

// Dashboard Stats
export type DashboardStats = {
  totalItems: number;
  lowStockItems: number;
  outOfStockItems: number;
  totalValue: number; // Optional
};
