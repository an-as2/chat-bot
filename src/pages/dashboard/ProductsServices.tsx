import { useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTenant } from "@/hooks/useTenant";
import { 
  Plus, 
  Pencil, 
  Trash2, 
  Search, 
  Download, 
  Upload,
  Package,
  Briefcase,
  Loader2
} from "lucide-react";
import * as XLSX from "xlsx";

interface ProductService {
  id: string;
  name: string;
  type: string;
  price: number;
  description: string | null;
  created_at: string;
}

const typeOptions = [
  { value: "product", label: "منتج", icon: Package },
  { value: "service", label: "خدمة", icon: Briefcase },
];

export default function ProductsServices() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { tenant } = useTenant();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ProductService | null>(null);
  const [deleteItem, setDeleteItem] = useState<ProductService | null>(null);
  
  const [formData, setFormData] = useState({
    name: "",
    type: "product",
    price: "",
    description: "",
  });

  // Fetch products/services
  const { data: items = [], isLoading } = useQuery({
    queryKey: ["products-services", tenant?.id],
    queryFn: async () => {
      if (!tenant?.id) return [];
      const { data, error } = await supabase
        .from("products_services")
        .select("*")
        .eq("tenant_id", tenant.id)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as ProductService[];
    },
    enabled: !!tenant?.id,
  });

  // Create/Update mutation
  const saveMutation = useMutation({
    mutationFn: async (data: typeof formData & { id?: string }) => {
      if (!tenant?.id) throw new Error("No tenant");
      
      const payload = {
        name: data.name,
        type: data.type,
        price: parseFloat(data.price) || 0,
        description: data.description || null,
        tenant_id: tenant.id,
      };

      if (data.id) {
        const { error } = await supabase
          .from("products_services")
          .update(payload)
          .eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("products_services")
          .insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products-services"] });
      setIsDialogOpen(false);
      resetForm();
      toast({
        title: editingItem ? "تم التحديث" : "تمت الإضافة",
        description: editingItem 
          ? "تم تحديث العنصر بنجاح" 
          : "تمت إضافة العنصر بنجاح",
      });
    },
    onError: (error) => {
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء الحفظ",
        variant: "destructive",
      });
      console.error(error);
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("products_services")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products-services"] });
      setDeleteItem(null);
      toast({
        title: "تم الحذف",
        description: "تم حذف العنصر بنجاح",
      });
    },
    onError: () => {
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء الحذف",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({ name: "", type: "product", price: "", description: "" });
    setEditingItem(null);
  };

  const handleEdit = (item: ProductService) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      type: item.type,
      price: item.price.toString(),
      description: item.description || "",
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast({
        title: "خطأ",
        description: "يرجى إدخال اسم المنتج أو الخدمة",
        variant: "destructive",
      });
      return;
    }
    saveMutation.mutate({ ...formData, id: editingItem?.id });
  };

  // Export to Excel
  const handleExport = () => {
    const exportData = items.map(item => ({
      "الاسم": item.name,
      "النوع": item.type === "product" ? "منتج" : "خدمة",
      "السعر": item.price,
      "الوصف": item.description || "",
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "المنتجات والخدمات");
    XLSX.writeFile(wb, "products_services.xlsx");
    
    toast({
      title: "تم التصدير",
      description: "تم تصدير البيانات إلى ملف Excel بنجاح",
    });
  };

  // Import from Excel
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !tenant?.id) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        const itemsToInsert = jsonData.map((row: any) => ({
          name: row["الاسم"] || row["name"] || "",
          type: row["النوع"] === "خدمة" || row["type"] === "service" ? "service" : "product",
          price: parseFloat(row["السعر"] || row["price"]) || 0,
          description: row["الوصف"] || row["description"] || null,
          tenant_id: tenant.id,
        })).filter(item => item.name);

        if (itemsToInsert.length === 0) {
          toast({
            title: "خطأ",
            description: "لم يتم العثور على بيانات صالحة في الملف",
            variant: "destructive",
          });
          return;
        }

        const { error } = await supabase
          .from("products_services")
          .insert(itemsToInsert);

        if (error) throw error;

        queryClient.invalidateQueries({ queryKey: ["products-services"] });
        toast({
          title: "تم الاستيراد",
          description: `تم استيراد ${itemsToInsert.length} عنصر بنجاح`,
        });
      } catch (error) {
        console.error(error);
        toast({
          title: "خطأ",
          description: "حدث خطأ أثناء استيراد الملف",
          variant: "destructive",
        });
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  // Filter items
  const filteredItems = items.filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardLayout title="المنتجات والخدمات" subtitle="إدارة المنتجات والخدمات الخاصة بك">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const templateData = [
                  { 'الاسم': 'منتج مثال', 'النوع': 'منتج', 'السعر': 100, 'الوصف': 'وصف المنتج هنا' },
                  { 'الاسم': 'خدمة مثال', 'النوع': 'خدمة', 'السعر': 200, 'الوصف': 'وصف الخدمة هنا' },
                ];
                const ws = XLSX.utils.json_to_sheet(templateData);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, 'المنتجات والخدمات');
                XLSX.writeFile(wb, 'products_services_template.xlsx');
                toast({
                  title: "تم التحميل",
                  description: "تم تحميل قالب الاستيراد بنجاح",
                });
              }}
            >
              <Download className="w-4 h-4 ml-2" />
              تحميل القالب
            </Button>
            
            <label className="cursor-pointer">
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleImport}
                className="hidden"
              />
              <Button variant="outline" size="sm" asChild>
                <span>
                  <Upload className="w-4 h-4 ml-2" />
                  استيراد Excel
                </span>
              </Button>
            </label>
            
            <Button variant="outline" size="sm" onClick={handleExport} disabled={items.length === 0}>
              <Download className="w-4 h-4 ml-2" />
              تصدير Excel
            </Button>
            
            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="w-4 h-4 ml-2" />
                  إضافة جديد
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md" dir="rtl">
                <DialogHeader>
                  <DialogTitle>
                    {editingItem ? "تعديل العنصر" : "إضافة عنصر جديد"}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">الاسم *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="اسم المنتج أو الخدمة"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="type">النوع</Label>
                    <Select
                      value={formData.type}
                      onValueChange={(value) => setFormData({ ...formData, type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {typeOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex items-center gap-2">
                              <option.icon className="w-4 h-4" />
                              {option.label}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="price">السعر</Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      placeholder="0.00"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="description">الوصف</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="وصف اختياري..."
                      rows={3}
                    />
                  </div>
                  
                  <div className="flex gap-2 pt-4">
                    <Button type="submit" className="flex-1" disabled={saveMutation.isPending}>
                      {saveMutation.isPending && <Loader2 className="w-4 h-4 ml-2 animate-spin" />}
                      {editingItem ? "تحديث" : "إضافة"}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      إلغاء
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="بحث..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pr-10"
          />
        </div>

        {/* Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              {searchTerm ? "لا توجد نتائج مطابقة" : "لا توجد منتجات أو خدمات بعد"}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">الاسم</TableHead>
                  <TableHead className="text-right">النوع</TableHead>
                  <TableHead className="text-right">السعر</TableHead>
                  <TableHead className="text-right">الوصف</TableHead>
                  <TableHead className="text-right w-24">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => {
                  const typeInfo = typeOptions.find(t => t.value === item.type);
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {typeInfo && <typeInfo.icon className="w-4 h-4 text-muted-foreground" />}
                          <span>{typeInfo?.label || item.type}</span>
                        </div>
                      </TableCell>
                      <TableCell>{item.price.toFixed(2)} ر.س</TableCell>
                      <TableCell className="max-w-xs truncate">
                        {item.description || "-"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(item)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteItem(item)}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>

        {/* Delete Confirmation */}
        <AlertDialog open={!!deleteItem} onOpenChange={() => setDeleteItem(null)}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
              <AlertDialogDescription>
                هل أنت متأكد من حذف "{deleteItem?.name}"؟ لا يمكن التراجع عن هذا الإجراء.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel>إلغاء</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteItem && deleteMutation.mutate(deleteItem.id)}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleteMutation.isPending && <Loader2 className="w-4 h-4 ml-2 animate-spin" />}
                حذف
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
