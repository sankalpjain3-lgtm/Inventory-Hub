import { useState } from "react";
import { useCategories, useCreateCategory, useUpdateCategory, useDeleteCategory } from "@/hooks/use-inventory";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Layers, Pencil } from "lucide-react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { insertCategorySchema, type Category } from "@shared/schema";

export default function CategoriesPage() {
  const { data: categories, isLoading } = useCategories();
  const { user } = useAuth();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
  const { mutate: deleteCategory, isPending: isDeleting } = useDeleteCategory();
  const { toast } = useToast();
  const isAdmin = user?.role === "admin";

  function handleDelete() {
    if (!deletingCategory) return;
    deleteCategory(deletingCategory.id, {
      onSuccess: () => {
        setDeletingCategory(null);
        toast({ title: "Category deleted" });
      },
      onError: () => {
        toast({ title: "Failed to delete category", description: "It may have items associated with it.", variant: "destructive" });
      }
    });
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display tracking-tight" data-testid="text-categories-title">Categories</h2>
          <p className="text-muted-foreground mt-1">Define item types and their custom attributes.</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setIsCreateOpen(true)} className="shadow-lg shadow-primary/20" data-testid="button-create-category">
            <Plus className="mr-2 h-4 w-4" /> Create Category
          </Button>
        )}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories?.map((cat) => (
          <Card key={cat.id} className="border-border/60" data-testid={`card-category-${cat.id}`}>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Layers className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle>{cat.name}</CardTitle>
                </div>
                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setEditingCategory(cat)} data-testid={`button-edit-category-${cat.id}`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeletingCategory(cat)} data-testid={`button-delete-category-${cat.id}`}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <CardDescription className="mb-4">{cat.description || "No description provided."}</CardDescription>
              {cat.customFields && cat.customFields.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Custom Fields</p>
                  <div className="flex flex-wrap gap-2">
                    {cat.customFields.map((field: any, idx: number) => (
                      <span key={idx} className="inline-flex items-center px-2 py-1 rounded-md bg-muted text-xs font-medium">
                        {field.name} <span className="text-muted-foreground ml-1">({field.type})</span>
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">No custom fields</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <CategoryFormDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        mode="create"
      />

      {editingCategory && (
        <CategoryFormDialog
          open={!!editingCategory}
          onOpenChange={(open) => { if (!open) setEditingCategory(null); }}
          mode="edit"
          category={editingCategory}
        />
      )}

      <AlertDialog open={!!deletingCategory} onOpenChange={(open) => { if (!open) setDeletingCategory(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Category</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingCategory?.name}"? This cannot be undone. Items in this category may be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete-category">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive text-destructive-foreground" data-testid="button-confirm-delete-category">
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CategoryFormDialog({ open, onOpenChange, mode, category }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  mode: "create" | "edit";
  category?: Category;
}) {
  const { mutate: createCategory, isPending: isCreating } = useCreateCategory();
  const { mutate: updateCategory, isPending: isUpdating } = useUpdateCategory();
  const { toast } = useToast();
  const isPending = isCreating || isUpdating;

  const form = useForm({
    resolver: zodResolver(insertCategorySchema),
    defaultValues: {
      name: category?.name || "",
      description: category?.description || "",
      customFields: (category?.customFields as any[]) || [],
    }
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "customFields",
  });

  function onSubmit(data: any) {
    if (mode === "edit" && category) {
      updateCategory({ id: category.id, data }, {
        onSuccess: () => {
          onOpenChange(false);
          toast({ title: "Category updated" });
        }
      });
    } else {
      createCategory(data, {
        onSuccess: () => {
          onOpenChange(false);
          form.reset();
          toast({ title: "Category created" });
        }
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "edit" ? "Edit Category" : "Create Category"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Electronics" {...field} data-testid="input-category-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Input placeholder="Devices and accessories..." {...field} value={field.value || ''} data-testid="input-category-description" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-4">
              <div className="flex justify-between items-center flex-wrap gap-2">
                <h4 className="text-sm font-medium">Custom Fields</h4>
                <Button type="button" variant="outline" size="sm" onClick={() => append({ name: "", type: "text" })} data-testid="button-add-custom-field">
                  <Plus className="h-3 w-3 mr-2" /> Add Field
                </Button>
              </div>
              
              <div className="space-y-3">
                {fields.map((field, index) => (
                  <div key={field.id} className="flex gap-2 items-end flex-wrap">
                    <FormField
                      control={form.control}
                      name={`customFields.${index}.name`}
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormControl>
                            <Input placeholder="Field Name (e.g., Warranty)" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`customFields.${index}.type`}
                      render={({ field }) => (
                        <FormItem className="w-[120px]">
                          <FormControl>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="text">Text</SelectItem>
                                <SelectItem value="number">Number</SelectItem>
                                <SelectItem value="date">Date</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isPending} data-testid="button-submit-category">
              {isPending ? (mode === "edit" ? "Updating..." : "Creating...") : (mode === "edit" ? "Update Category" : "Create Category")}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
