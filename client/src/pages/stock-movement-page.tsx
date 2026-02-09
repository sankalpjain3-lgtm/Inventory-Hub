import { useState } from "react";
import { useItems, useCreateStockMovement } from "@/hooks/use-inventory";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ArrowRightLeft, ArrowUpCircle, ArrowDownCircle, AlertCircle } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertMovementSchema } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useAuth } from "@/hooks/use-auth";

export default function StockMovementPage() {
  const { data: items } = useItems();
  const { mutate: createMovement, isPending } = useCreateStockMovement();
  const { toast } = useToast();
  const { user } = useAuth();

  const form = useForm({
    resolver: zodResolver(insertMovementSchema.omit({ userId: true })),
    defaultValues: {
      itemId: undefined,
      type: "in" as const,
      quantity: 1,
      reason: "",
    }
  });

  function onSubmit(data: any) {
    createMovement(data, {
      onSuccess: () => {
        toast({ title: "Stock movement recorded" });
        form.reset({
          itemId: undefined,
          type: "in",
          quantity: 1,
          reason: "",
        });
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  }

  const selectedType = form.watch("type");

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold font-display tracking-tight">Record Stock Movement</h2>
        <p className="text-muted-foreground mt-2">Log incoming shipments, sales, or inventory adjustments.</p>
      </div>

      <Card className="border-border/60 shadow-lg">
        <CardHeader className="border-b border-border/40 bg-muted/20">
          <div className="flex items-center justify-center gap-2">
            {selectedType === 'in' && <ArrowUpCircle className="h-6 w-6 text-green-500" />}
            {selectedType === 'out' && <ArrowDownCircle className="h-6 w-6 text-red-500" />}
            {selectedType === 'adjustment' && <AlertCircle className="h-6 w-6 text-blue-500" />}
            <CardTitle>Transaction Details</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Movement Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="in">Stock In (Receive)</SelectItem>
                        <SelectItem value="out">Stock Out (Ship/Sell)</SelectItem>
                        <SelectItem value="adjustment">Adjustment (Correction)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="itemId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Item</FormLabel>
                    <Select onValueChange={(val) => field.onChange(Number(val))} value={field.value ? String(field.value) : undefined}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select Item" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {items?.map((item) => (
                          <SelectItem key={item.id} value={String(item.id)}>
                            {item.name} <span className="text-muted-foreground text-xs">({item.sku}) - Cur: {item.quantity}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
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
                      <Input type="number" min="1" {...field} onChange={e => field.onChange(Number(e.target.value))} />
                    </FormControl>
                    <p className="text-xs text-muted-foreground">Always enter a positive number. Logic handles +/ - based on Type.</p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reason / Notes</FormLabel>
                    <FormControl>
                      <Textarea placeholder="e.g., PO #1234, Damaged goods, Quarterly Audit" {...field} value={field.value || ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" className="w-full h-11" disabled={isPending}>
                {isPending ? "Recording..." : "Submit Transaction"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
