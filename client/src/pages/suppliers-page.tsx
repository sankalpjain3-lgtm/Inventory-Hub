import { useState } from "react";
import { useSuppliers, useCreateSupplier, useUpdateSupplier, useDeleteSupplier } from "@/hooks/use-inventory";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Truck, Plus, MapPin, Phone, Pencil, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertSupplierSchema, type Supplier } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export default function SuppliersPage() {
  const { data: suppliers, isLoading } = useSuppliers();
  const { user } = useAuth();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [deletingSupplier, setDeletingSupplier] = useState<Supplier | null>(null);
  const { mutate: deleteSupplier, isPending: isDeleting } = useDeleteSupplier();
  const { toast } = useToast();
  const isAdmin = user?.role === "admin";

  function handleDelete() {
    if (!deletingSupplier) return;
    deleteSupplier(deletingSupplier.id, {
      onSuccess: () => {
        setDeletingSupplier(null);
        toast({ title: "Supplier deleted" });
      },
      onError: () => {
        toast({ title: "Failed to delete supplier", description: "It may have items associated with it.", variant: "destructive" });
      }
    });
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display tracking-tight" data-testid="text-suppliers-title">Suppliers</h2>
          <p className="text-muted-foreground mt-1">Manage vendor relationships.</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setIsCreateOpen(true)} className="shadow-lg shadow-primary/20" data-testid="button-add-supplier">
            <Plus className="mr-2 h-4 w-4" /> Add Supplier
          </Button>
        )}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {suppliers?.map((supplier) => (
          <Card key={supplier.id} className="border-border/60" data-testid={`card-supplier-${supplier.id}`}>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 text-primary rounded-lg">
                    <Truck className="h-5 w-5" />
                  </div>
                  <CardTitle>{supplier.name}</CardTitle>
                </div>
                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setEditingSupplier(supplier)} data-testid={`button-edit-supplier-${supplier.id}`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeletingSupplier(supplier)} data-testid={`button-delete-supplier-${supplier.id}`}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-3 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{supplier.address || "No address listed"}</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Phone className="h-4 w-4 shrink-0" />
                <span>{supplier.contactInfo || "No contact info"}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <SupplierFormDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        mode="create"
      />

      {editingSupplier && (
        <SupplierFormDialog
          open={!!editingSupplier}
          onOpenChange={(open) => { if (!open) setEditingSupplier(null); }}
          mode="edit"
          supplier={editingSupplier}
        />
      )}

      <AlertDialog open={!!deletingSupplier} onOpenChange={(open) => { if (!open) setDeletingSupplier(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Supplier</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingSupplier?.name}"? This cannot be undone. Items from this supplier may be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete-supplier">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive text-destructive-foreground" data-testid="button-confirm-delete-supplier">
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SupplierFormDialog({ open, onOpenChange, mode, supplier }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  mode: "create" | "edit";
  supplier?: Supplier;
}) {
  const { mutate: createSupplier, isPending: isCreating } = useCreateSupplier();
  const { mutate: updateSupplier, isPending: isUpdating } = useUpdateSupplier();
  const { toast } = useToast();
  const isPending = isCreating || isUpdating;

  const form = useForm({
    resolver: zodResolver(insertSupplierSchema),
    defaultValues: {
      name: supplier?.name || "",
      contactInfo: supplier?.contactInfo || "",
      address: supplier?.address || "",
    }
  });

  function onSubmit(data: any) {
    if (mode === "edit" && supplier) {
      updateSupplier({ id: supplier.id, data }, {
        onSuccess: () => {
          onOpenChange(false);
          toast({ title: "Supplier updated" });
        }
      });
    } else {
      createSupplier(data, {
        onSuccess: () => {
          onOpenChange(false);
          form.reset();
          toast({ title: "Supplier added" });
        }
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === "edit" ? "Edit Supplier" : "Add Supplier"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Supplier Name" {...field} data-testid="input-supplier-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="contactInfo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contact Info</FormLabel>
                  <FormControl>
                    <Input placeholder="Email or Phone" {...field} value={field.value || ''} data-testid="input-supplier-contact" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address</FormLabel>
                  <FormControl>
                    <Input placeholder="Physical Address" {...field} value={field.value || ''} data-testid="input-supplier-address" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={isPending} data-testid="button-submit-supplier">
              {isPending ? (mode === "edit" ? "Updating..." : "Adding...") : (mode === "edit" ? "Update Supplier" : "Add Supplier")}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
