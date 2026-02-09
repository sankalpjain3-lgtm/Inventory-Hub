import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { api, errorSchemas } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Set up authentication middleware and routes
  setupAuth(app);

  // === API ROUTES ===

  // Dashboard Stats
  app.get(api.dashboard.stats.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const stats = await storage.getDashboardStats();
    const recentActivity = await storage.getRecentActivity();
    
    res.json({
      ...stats,
      recentActivity,
    });
  });

  // Items
  app.get(api.items.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const params = api.items.list.input?.parse(req.query);
    const items = await storage.getItems(params);
    res.json(items);
  });

  app.get(api.items.get.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const item = await storage.getItem(Number(req.params.id));
    if (!item) return res.status(404).json({ message: "Item not found" });
    res.json(item);
  });

  app.post(api.items.create.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') return res.sendStatus(401);

    try {
      const input = api.items.create.input.parse(req.body);
      const item = await storage.createItem(input);
      res.status(201).json(item);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.patch(api.items.update.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') return res.sendStatus(401);

    try {
      const input = api.items.update.input.parse(req.body);
      const item = await storage.updateItem(Number(req.params.id), input);
      res.json(item);
    } catch (err) {
      return res.status(404).json({ message: "Item not found" });
    }
  });

  app.delete(api.items.delete.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') return res.sendStatus(401);

    try {
      await storage.deleteItem(Number(req.params.id));
      res.sendStatus(204);
    } catch (err) {
      return res.status(404).json({ message: "Item not found" });
    }
  });

  // Categories
  app.get(api.categories.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const categories = await storage.getCategories();
    res.json(categories);
  });

  app.post(api.categories.create.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') return res.sendStatus(401);

    try {
      const input = api.categories.create.input.parse(req.body);
      const category = await storage.createCategory(input);
      res.status(201).json(category);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.patch(api.categories.update.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') return res.sendStatus(401);
    try {
      const input = api.categories.update.input.parse(req.body);
      const category = await storage.updateCategory(Number(req.params.id), input);
      res.json(category);
    } catch (err) {
      return res.status(404).json({ message: "Category not found" });
    }
  });

  app.delete(api.categories.delete.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') return res.sendStatus(401);
    try {
      await storage.deleteCategory(Number(req.params.id));
      res.sendStatus(204);
    } catch (err) {
      return res.status(404).json({ message: "Category not found" });
    }
  });

  // Suppliers
  app.get(api.suppliers.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const suppliers = await storage.getSuppliers();
    res.json(suppliers);
  });

  app.post(api.suppliers.create.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') return res.sendStatus(401);

    try {
      const input = api.suppliers.create.input.parse(req.body);
      const supplier = await storage.createSupplier(input);
      res.status(201).json(supplier);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.patch(api.suppliers.update.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') return res.sendStatus(401);
    try {
      const input = api.suppliers.update.input.parse(req.body);
      const supplier = await storage.updateSupplier(Number(req.params.id), input);
      res.json(supplier);
    } catch (err) {
      return res.status(404).json({ message: "Supplier not found" });
    }
  });

  app.delete(api.suppliers.delete.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') return res.sendStatus(401);
    try {
      await storage.deleteSupplier(Number(req.params.id));
      res.sendStatus(204);
    } catch (err) {
      return res.status(404).json({ message: "Supplier not found" });
    }
  });

  // Stock Movement
  app.post(api.stock.movement.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const input = api.stock.movement.input.parse(req.body);
      const movement = await storage.createStockMovement({
        ...input,
        userId: req.user!.id,
      });
      res.status(201).json(movement);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // User Management (Admin only)
  app.get(api.users.list.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') return res.sendStatus(401);
    const allUsers = await storage.getUsers();
    const sanitized = allUsers.map(({ password, ...rest }) => rest);
    res.json(sanitized);
  });

  app.post(api.users.create.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') return res.sendStatus(401);
    try {
      const input = api.users.create.input.parse(req.body);
      const hashedPassword = await hashPasswordForSeed(input.password);
      const user = await storage.createUser({ ...input, password: hashedPassword });
      const { password, ...sanitized } = user;
      res.status(201).json(sanitized);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      return res.status(400).json({ message: "Username already exists" });
    }
  });

  app.patch(api.users.update.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') return res.sendStatus(401);
    try {
      const input = api.users.update.input.parse(req.body);
      if (input.password) {
        input.password = await hashPasswordForSeed(input.password);
      }
      const user = await storage.updateUser(Number(req.params.id), input);
      const { password, ...sanitized } = user;
      res.json(sanitized);
    } catch (err) {
      return res.status(404).json({ message: "User not found" });
    }
  });

  app.delete(api.users.delete.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user?.role !== 'admin') return res.sendStatus(401);
    if (Number(req.params.id) === req.user?.id) {
      return res.status(400).json({ message: "Cannot delete your own account" });
    }
    try {
      await storage.deleteUser(Number(req.params.id));
      res.sendStatus(204);
    } catch (err) {
      return res.status(404).json({ message: "User not found" });
    }
  });

  // Seed Data Endpoint (Optional, usually run at startup)
  // For simplicity, we'll check and seed on server start, 
  // but we can also expose an endpoint for manual re-seeding if needed.
  seedDatabase(); // Call at end

  return httpServer;
}

import { hashPasswordForSeed } from "./auth";

// Seed Function
async function seedDatabase() {
  const existingUsers = await storage.getUserByUsername("admin");
  if (existingUsers) return;

  const hashedPassword = await hashPasswordForSeed("password123");

  // Create Admin
  await storage.createUser({
    username: "admin",
    password: hashedPassword,
    role: "admin",
  });

  // Create Staff
  await storage.createUser({
    username: "staff",
    password: hashedPassword,
    role: "staff",
  });

  // Create Categories
  const electronics = await storage.createCategory({
    name: "Electronics",
    description: "Gadgets and devices",
    customFields: [
      { name: "Warranty Expiry", type: "date" },
      { name: "Serial Number", type: "text" }
    ]
  });

  const clothing = await storage.createCategory({
    name: "Clothing",
    description: "Apparel and accessories",
    customFields: [
      { name: "Size", type: "dropdown", options: ["S", "M", "L", "XL"] },
      { name: "Material", type: "text" }
    ]
  });

  // Create Suppliers
  const supplier = await storage.createSupplier({
    name: "Global Tech Supply",
    contactInfo: "contact@globaltech.com",
    address: "123 Tech Park"
  });

  // Create Items
  await storage.createItem({
    sku: "LAP-001",
    name: "Pro Laptop 2025",
    categoryId: electronics.id,
    quantity: 50,
    reorderLevel: 10,
    unitPrice: "1299.99",
    supplierId: supplier.id,
    attributes: { "Warranty Expiry": "2026-01-01", "Serial Number": "SN-9999" }
  });

  await storage.createItem({
    sku: "TSH-BLK-M",
    name: "Basic Black T-Shirt",
    categoryId: clothing.id,
    quantity: 5,
    reorderLevel: 20,
    unitPrice: "24.99",
    supplierId: supplier.id,
    attributes: { "Size": "M", "Material": "Cotton" }
  });
  
  console.log("Database seeded successfully!");
}
