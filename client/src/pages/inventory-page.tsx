import { useState } from "react";
import { useItems, useCategories, useCreateItem, useUpdateItem, useDeleteItem, useSuppliers } from "@/hooks/use-inventory";
import { useAuth } from "@/hooks/use-auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Search, Plus, Loader2, Edit, Trash2, Filter } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertItemSchema } from "@shared/schema";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { ItemWithCategory } from "@shared/schema";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export default function InventoryPage() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { user } = useAuth();

  // Derived filter object
  const filters = {
    search: search || undefined,
    categoryId: categoryFilter !== "all" ? categoryFilter : undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
  } as any;

  const { data: items, isLoading } = useItems(filters);
  const { data: categories } = useCategories();

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display tracking-tight">Inventory</h2>
          <p className="text-muted-foreground mt-1">Manage your products and stock levels.</p>
        </div>
        {user?.role === 'admin' && (
          <Button onClick={() => setIsCreateOpen(true)} className="shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 transition-all">
            <Plus className="mr-2 h-4 w-4" /> Add Item
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 bg-card p-4 rounded-xl border border-border/50 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search by name or SKU..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-muted/20 border-border/50 focus:bg-background transition-colors"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories?.map((c) => (
              <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="in_stock">In Stock</SelectItem>
            <SelectItem value="low_stock">Low Stock</SelectItem>
            <SelectItem value="out_of_stock">Out of Stock</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="border rounded-xl bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead className="font-semibold">SKU</TableHead>
              <TableHead className="font-semibold">Name</TableHead>
              <TableHead className="font-semibold">Category</TableHead>
              <TableHead className="font-semibold">Unit Price</TableHead>
              <TableHead className="font-semibold">Quantity</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
              {user?.role === 'admin' && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : items?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  No items found.
                </TableCell>
              </TableRow>
            ) : (
              items?.map((item) => (
                <ItemRow key={item.id} item={item} isAdmin={user?.role === 'admin'} />
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Create Modal */}
      <ItemDialog 
        open={isCreateOpen} 
        onOpenChange={setIsCreateOpen} 
      />
    </div>
  );
}

function ItemRow({ item, isAdmin }: { item: ItemWithCategory, isAdmin: boolean }) {
  const status = item.quantity === 0 ? 'out' : item.quantity <= item.reorderLevel ? 'low' : 'ok';
  
  return (
    <TableRow className="hover:bg-muted/20 transition-colors">
      <TableCell className="font-mono text-xs">{item.sku}</TableCell>
      <TableCell className="font-medium">{item.name}</TableCell>
      <TableCell>
        <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 font-normal">
          {item.category.name}
        </Badge>
      </TableCell>
      <TableCell>${parseFloat(item.unitPrice || "0").toFixed(2)}</TableCell>
      <TableCell>{item.quantity}</TableCell>
      <TableCell>
        <StatusBadge status={status} />
      </TableCell>
      {isAdmin && (
        <TableCell className="text-right">
          <div className="flex justify-end gap-2">
            <ItemDialog item={item} trigger={<Button variant="ghost" size="icon" className="h-8 w-8 hover:text-primary"><Edit className="h-4 w-4" /></Button>} />
            <DeleteDialog id={item.id} trigger={<Button variant="ghost" size="icon" className="h-8 w-8 hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>} />
          </div>
        </TableCell>
      )}
    </TableRow>
  );
}

function StatusBadge({ status }: { status: 'ok' | 'low' | 'out' }) {
  if (status === 'out') {
    return <Badge variant="destructive" className="font-medium">Out of Stock</Badge>;
  }
  if (status === 'low') {
    return <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 font-medium">Low Stock</Badge>;
  }
  return <Badge className="bg-primary/10 text-primary border-primary/20 font-medium">In Stock</Badge>;
}

// --- Forms & Modals ---

function ItemDialog({ open, onOpenChange, item, trigger }: { open?: boolean, onOpenChange?: (open: boolean) => void, item?: ItemWithCategory, trigger?: React.ReactNode }) {
  const isEditing = !!item;
  const { mutate: createItem, isPending: isCreating } = useCreateItem();
  const { mutate: updateItem, isPending: isUpdating } = useUpdateItem();
  const { data: categories } = useCategories();
  const { data: suppliers } = useSuppliers();
  const [internalOpen, setInternalOpen] = useState(false);
  
  const show = open !== undefined ? open : internalOpen;
  const setShow = onOpenChange || setInternalOpen;
  const { toast } = useToast();

  const form = useForm({
    resolver: zodResolver(insertItemSchema),
    defaultValues: item ? {
      name: item.name,
      sku: item.sku,
      categoryId: item.categoryId,
      quantity: item.quantity,
      reorderLevel: item.reorderLevel,
      unitPrice: item.unitPrice || "0",
      supplierId: item.supplierId,
      attributes: item.attributes || {},
    } : {
      name: "",
      sku: "",
      categoryId: undefined,
      quantity: 0,
      reorderLevel: 10,
      unitPrice: "0",
      supplierId: undefined,
      attributes: {},
    }
  });

  const selectedCategoryId = form.watch("categoryId");
  const selectedCategory = categories?.find(c => c.id === selectedCategoryId);

  function onSubmit(data: any) {
    if (isEditing) {
      updateItem({ id: item.id, data }, {
        onSuccess: () => {
          setShow(false);
          toast({ title: "Item updated successfully" });
        }
      });
    } else {
      createItem(data, {
        onSuccess: () => {
          setShow(false);
          form.reset();
          toast({ title: "Item created successfully" });
        }
      });
    }
  }

  return (
    <Dialog open={show} onOpenChange={setShow}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Item" : "Create New Item"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Product Name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="sku"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>SKU</FormLabel>
                    <FormControl>
                      <Input placeholder="ITEM-001" {...field} disabled={isEditing} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={(val) => field.onChange(Number(val))} defaultValue={field.value ? String(field.value) : undefined}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select Category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories?.map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="supplierId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Supplier</FormLabel>
                    <Select onValueChange={(val) => field.onChange(Number(val))} defaultValue={field.value ? String(field.value) : undefined}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select Supplier" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {suppliers?.map((s) => (
                          <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="unitPrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unit Price ($)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" min="0" placeholder="0.00" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantity</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} onChange={e => field.onChange(Number(e.target.value))} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="reorderLevel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reorder Level</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} onChange={e => field.onChange(Number(e.target.value))} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Dynamic Custom Fields */}
            {selectedCategory && selectedCategory.customFields && selectedCategory.customFields.length > 0 && (
              <div className="border p-4 rounded-lg bg-muted/20 space-y-4">
                <h4 className="text-sm font-semibold mb-2">Category Attributes</h4>
                {selectedCategory.customFields.map((cf: any) => (
                  <FormField
                    key={cf.name}
                    control={form.control}
                    name={`attributes.${cf.name}`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{cf.name}</FormLabel>
                        <FormControl>
                          {cf.type === 'date' ? (
                            <Input type="date" {...field} value={field.value || ''} />
                          ) : cf.type === 'number' ? (
                            <Input type="number" {...field} value={field.value || ''} onChange={e => field.onChange(Number(e.target.value))} />
                          ) : (
                            <Input type="text" {...field} value={field.value || ''} />
                          )}
                        </FormControl>
                      </FormItem>
                    )}
                  />
                ))}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isCreating || isUpdating}>
              {isCreating || isUpdating ? <Loader2 className="animate-spin mr-2" /> : null}
              {isEditing ? "Save Changes" : "Create Item"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({ id, trigger }: { id: number, trigger: React.ReactNode }) {
  const { mutate: deleteItem, isPending } = useDeleteItem();
  const { toast } = useToast();

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete the item from inventory.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction 
            onClick={() => deleteItem(id, { onSuccess: () => toast({ title: "Item deleted" }) })}
            className="bg-destructive hover:bg-destructive/90"
            disabled={isPending}
          >
            {isPending ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
