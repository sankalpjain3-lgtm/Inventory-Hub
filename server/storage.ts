import { db } from "./db";
import { 
  users, items, categories, suppliers, stockMovements,
  type User, type InsertUser,
  type Item, type InsertItem, type ItemWithCategory,
  type Category, type InsertCategory,
  type Supplier, type InsertSupplier,
  type StockMovement, type InsertStockMovement,
  type DashboardStats
} from "@shared/schema";
import { eq, like, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  // Auth
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUsers(): Promise<User[]>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User>;
  deleteUser(id: number): Promise<void>;

  // Items
  getItems(params?: { search?: string; categoryId?: string; status?: string }): Promise<(Item & { category: Category })[]>;
  getItem(id: number): Promise<(Item & { category: Category }) | undefined>;
  createItem(item: InsertItem): Promise<Item>;
  updateItem(id: number, item: Partial<InsertItem>): Promise<Item>;
  deleteItem(id: number): Promise<void>;

  // Categories
  getCategories(): Promise<Category[]>;
  getCategory(id: number): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: number, category: Partial<InsertCategory>): Promise<Category>;
  deleteCategory(id: number): Promise<void>;

  // Suppliers
  getSuppliers(): Promise<Supplier[]>;
  createSupplier(supplier: InsertSupplier): Promise<Supplier>;
  getSupplier(id: number): Promise<Supplier | undefined>;
  updateSupplier(id: number, supplier: Partial<InsertSupplier>): Promise<Supplier>;
  deleteSupplier(id: number): Promise<void>;

  // Stock Movements
  createStockMovement(movement: InsertStockMovement): Promise<StockMovement>;
  getRecentActivity(): Promise<(StockMovement & { item: { name: string; sku: string }; user: { username: string } })[]>;

  // Dashboard
  getDashboardStats(): Promise<DashboardStats>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async updateUser(id: number, user: Partial<InsertUser>): Promise<User> {
    const [updated] = await db.update(users)
      .set(user)
      .where(eq(users.id, id))
      .returning();
    return updated;
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async getItems(params?: { search?: string; categoryId?: string; status?: string }): Promise<(Item & { category: Category })[]> {
    let query = db.select({
      id: items.id,
      sku: items.sku,
      name: items.name,
      categoryId: items.categoryId,
      quantity: items.quantity,
      reorderLevel: items.reorderLevel,
      unitPrice: items.unitPrice,
      supplierId: items.supplierId,
      attributes: items.attributes,
      createdAt: items.createdAt,
      updatedAt: items.updatedAt,
      category: categories,
    })
    .from(items)
    .leftJoin(categories, eq(items.categoryId, categories.id));

    const conditions = [];

    if (params?.search) {
      conditions.push(
        sql`(${items.name} ILIKE ${`%${params.search}%`} OR ${items.sku} ILIKE ${`%${params.search}%`})`
      );
    }

    if (params?.categoryId) {
      conditions.push(eq(items.categoryId, parseInt(params.categoryId)));
    }

    if (params?.status) {
      if (params.status === 'out_of_stock') {
        conditions.push(eq(items.quantity, 0));
      } else if (params.status === 'low_stock') {
        conditions.push(and(sql`${items.quantity} > 0`, sql`${items.quantity} <= ${items.reorderLevel}`));
      } else if (params.status === 'in_stock') {
        conditions.push(sql`${items.quantity} > ${items.reorderLevel}`);
      }
    }

    if (conditions.length > 0) {
      // @ts-ignore - Drizzle types can be tricky with dynamic where
      query = query.where(and(...conditions));
    }

    const results = await query;
    // Map result to match expected type structure
    return results.map(row => ({
      ...row,
      category: row.category!
    }));
  }

  async getItem(id: number): Promise<(Item & { category: Category }) | undefined> {
    const [result] = await db.select({
      id: items.id,
      sku: items.sku,
      name: items.name,
      categoryId: items.categoryId,
      quantity: items.quantity,
      reorderLevel: items.reorderLevel,
      unitPrice: items.unitPrice,
      supplierId: items.supplierId,
      attributes: items.attributes,
      createdAt: items.createdAt,
      updatedAt: items.updatedAt,
      category: categories,
    })
    .from(items)
    .leftJoin(categories, eq(items.categoryId, categories.id))
    .where(eq(items.id, id));

    if (!result) return undefined;
    
    return {
      ...result,
      category: result.category!
    };
  }

  async createItem(item: InsertItem): Promise<Item> {
    const [newItem] = await db.insert(items).values(item).returning();
    return newItem;
  }

  async updateItem(id: number, item: Partial<InsertItem>): Promise<Item> {
    const [updated] = await db.update(items)
      .set({ ...item, updatedAt: new Date() })
      .where(eq(items.id, id))
      .returning();
    return updated;
  }

  async deleteItem(id: number): Promise<void> {
    await db.delete(items).where(eq(items.id, id));
  }

  async getCategories(): Promise<Category[]> {
    return await db.select().from(categories);
  }

  async getCategory(id: number): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category;
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const [newCategory] = await db.insert(categories).values(category).returning();
    return newCategory;
  }

  async updateCategory(id: number, category: Partial<InsertCategory>): Promise<Category> {
    const [updated] = await db.update(categories)
      .set(category)
      .where(eq(categories.id, id))
      .returning();
    return updated;
  }

  async deleteCategory(id: number): Promise<void> {
    await db.delete(categories).where(eq(categories.id, id));
  }

  async getSuppliers(): Promise<Supplier[]> {
    return await db.select().from(suppliers);
  }

  async createSupplier(supplier: InsertSupplier): Promise<Supplier> {
    const [newSupplier] = await db.insert(suppliers).values(supplier).returning();
    return newSupplier;
  }

  async getSupplier(id: number): Promise<Supplier | undefined> {
    const [supplier] = await db.select().from(suppliers).where(eq(suppliers.id, id));
    return supplier;
  }

  async updateSupplier(id: number, supplier: Partial<InsertSupplier>): Promise<Supplier> {
    const [updated] = await db.update(suppliers)
      .set(supplier)
      .where(eq(suppliers.id, id))
      .returning();
    return updated;
  }

  async deleteSupplier(id: number): Promise<void> {
    await db.delete(suppliers).where(eq(suppliers.id, id));
  }

  async createStockMovement(movement: InsertStockMovement): Promise<StockMovement> {
    return await db.transaction(async (tx) => {
      // 1. Insert movement log
      const [newMovement] = await tx.insert(stockMovements).values(movement).returning();

      // 2. Update item quantity
      // Calculate adjustment: 
      // 'in' -> +quantity
      // 'out' -> -quantity
      // 'adjustment' -> could be + or - depending on input, usually we expect the user to send signed quantity or we handle logic.
      // Requirements say "Stock In, Stock Out, Adjustment".
      // Let's assume 'quantity' in movement is always positive magnitude, and we apply sign based on type.
      // OR 'quantity' is signed. 
      // Let's stick to: In = +qty, Out = -qty.
      // If type is 'out', we subtract.
      
      let change = movement.quantity;
      if (movement.type === 'out') {
        change = -Math.abs(movement.quantity);
      } else if (movement.type === 'in') {
        change = Math.abs(movement.quantity);
      }
      // For adjustment, we assume the quantity passed IS the adjustment amount (could be negative).

      await tx.update(items)
        .set({ 
          quantity: sql`${items.quantity} + ${change}`,
          updatedAt: new Date()
        })
        .where(eq(items.id, movement.itemId));

      return newMovement;
    });
  }

  async getRecentActivity(): Promise<(StockMovement & { item: { name: string; sku: string }; user: { username: string } })[]> {
    const results = await db.select({
      id: stockMovements.id,
      itemId: stockMovements.itemId,
      userId: stockMovements.userId,
      quantity: stockMovements.quantity,
      type: stockMovements.type,
      reason: stockMovements.reason,
      createdAt: stockMovements.createdAt,
      item: {
        name: items.name,
        sku: items.sku,
      },
      user: {
        username: users.username,
      }
    })
    .from(stockMovements)
    .leftJoin(items, eq(stockMovements.itemId, items.id))
    .leftJoin(users, eq(stockMovements.userId, users.id))
    .orderBy(desc(stockMovements.createdAt))
    .limit(10);

    return results as any;
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const allItems = await db.select().from(items);
    
    let totalItems = 0;
    let lowStockItems = 0;
    let outOfStockItems = 0;
    let totalValue = 0;

    for (const item of allItems) {
      totalItems++;
      const price = parseFloat(item.unitPrice) || 0;
      totalValue += item.quantity * price;
      if (item.quantity <= 0) {
        outOfStockItems++;
      } else if (item.quantity <= item.reorderLevel) {
        lowStockItems++;
      }
    }

    return {
      totalItems,
      lowStockItems,
      outOfStockItems,
      totalValue,
    };
  }
}

export const storage = new DatabaseStorage();
