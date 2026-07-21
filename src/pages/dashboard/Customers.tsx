import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Search, Plus, Phone, User, Pencil, Trash2, MessageSquare, Upload, Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/useTenant";
import * as XLSX from "xlsx";
interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  notes: string | null;
  created_at: string;
  messages_count?: number;
}

const Customers = () => {
  const navigate = useNavigate();
  const { tenant, loading: tenantLoading } = useTenant();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [newCustomer, setNewCustomer] = useState({ name: "", phone: "", email: "" });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    const fetchCustomers = async () => {
      if (!tenant) return;

      try {
        const { data, error } = await supabase
          .from("customers")
          .select("*")
          .eq("tenant_id", tenant.id)
          .order("created_at", { ascending: false });

        if (error) throw error;

        // Fetch message counts for each customer
        if (data) {
          const customersWithCounts = await Promise.all(
            data.map(async (customer) => {
              const { count } = await supabase
                .from("conversations")
                .select("id", { count: "exact", head: true })
                .eq("customer_id", customer.id);

              return { ...customer, messages_count: count || 0 };
            })
          );
          setCustomers(customersWithCounts);
        }
      } catch (error) {
        console.error("Error fetching customers:", error);
        toast.error("حدث خطأ أثناء تحميل العملاء");
      } finally {
        setLoading(false);
      }
    };

    if (tenant) {
      fetchCustomers();
    } else if (!tenantLoading) {
      setLoading(false);
    }
  }, [tenant, tenantLoading]);

  const filteredCustomers = customers.filter(
    (customer) =>
      customer.name.includes(searchQuery) ||
      customer.phone.includes(searchQuery) ||
      (customer.email && customer.email.includes(searchQuery))
  );

  const handleAddCustomer = async () => {
    if (!newCustomer.name || !newCustomer.phone) {
      toast.error("يرجى إدخال الاسم ورقم الهاتف");
      return;
    }

    if (!tenant) {
      toast.error("لم يتم العثور على المستأجر");
      return;
    }

    setSubmitting(true);

    try {
      if (editingCustomer) {
        const { error } = await supabase
          .from("customers")
          .update({
            name: newCustomer.name,
            phone: newCustomer.phone,
            email: newCustomer.email || null,
          })
          .eq("id", editingCustomer.id);

        if (error) throw error;

        setCustomers(
          customers.map((c) =>
            c.id === editingCustomer.id
              ? { ...c, name: newCustomer.name, phone: newCustomer.phone, email: newCustomer.email }
              : c
          )
        );
        toast.success("تم تحديث العميل بنجاح");
      } else {
        const { data, error } = await supabase
          .from("customers")
          .insert({
            tenant_id: tenant.id,
            name: newCustomer.name,
            phone: newCustomer.phone,
            email: newCustomer.email || null,
          })
          .select()
          .single();

        if (error) throw error;

        setCustomers([{ ...data, messages_count: 0 }, ...customers]);
        toast.success("تم إضافة العميل بنجاح");
      }

      resetForm();
    } catch (error: any) {
      console.error("Error saving customer:", error);
      toast.error(error.message || "حدث خطأ أثناء حفظ العميل");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setNewCustomer({ name: "", phone: "", email: "" });
    setEditingCustomer(null);
    setIsAddDialogOpen(false);
  };

  const handleEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setNewCustomer({
      name: customer.name,
      phone: customer.phone,
      email: customer.email || "",
    });
    setIsAddDialogOpen(true);
  };

  const handleDeleteCustomer = async (id: string) => {
    try {
      const { error } = await supabase.from("customers").delete().eq("id", id);

      if (error) throw error;

      setCustomers(customers.filter((c) => c.id !== id));
      toast.success("تم حذف العميل");
    } catch (error: any) {
      console.error("Error deleting customer:", error);
      toast.error("حدث خطأ أثناء حذف العميل");
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("ar-SA");
  };

  const handleDownloadTemplate = () => {
    const templateData = [
      { 'الاسم': 'عميل مثال', 'رقم الهاتف': '+966501234567', 'البريد الإلكتروني': 'example@email.com', 'ملاحظات': 'ملاحظات اختيارية' },
    ];
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'العملاء');
    XLSX.writeFile(wb, 'customers_template.xlsx');
    toast.success("تم تحميل قالب الاستيراد بنجاح");
  };

  const handleExportCustomers = () => {
    if (customers.length === 0) {
      toast.error("لا يوجد عملاء للتصدير");
      return;
    }

    const exportData = customers.map((customer) => ({
      'الاسم': customer.name,
      'رقم الهاتف': customer.phone,
      'البريد الإلكتروني': customer.email || '',
      'ملاحظات': customer.notes || '',
      'تاريخ الإضافة': formatDate(customer.created_at),
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'العملاء');
    XLSX.writeFile(wb, `customers_${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success("تم تصدير العملاء بنجاح");
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !tenant) return;

    setImporting(true);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      if (jsonData.length === 0) {
        toast.error("الملف فارغ");
        return;
      }

      const customersToInsert = jsonData.map((row: any) => ({
        tenant_id: tenant.id,
        name: row['الاسم'] || row['name'] || '',
        phone: String(row['رقم الهاتف'] || row['phone'] || ''),
        email: row['البريد الإلكتروني'] || row['email'] || null,
        notes: row['ملاحظات'] || row['notes'] || null,
      })).filter(c => c.name && c.phone);

      if (customersToInsert.length === 0) {
        toast.error("لم يتم العثور على بيانات صالحة للاستيراد");
        return;
      }

      const { data: insertedData, error } = await supabase
        .from("customers")
        .insert(customersToInsert)
        .select();

      if (error) throw error;

      if (insertedData) {
        const newCustomers = insertedData.map(c => ({ ...c, messages_count: 0 }));
        setCustomers([...newCustomers, ...customers]);
      }

      toast.success(`تم استيراد ${customersToInsert.length} عميل بنجاح`);
    } catch (error: any) {
      console.error("Error importing customers:", error);
      toast.error(error.message || "حدث خطأ أثناء استيراد العملاء");
    } finally {
      setImporting(false);
      event.target.value = '';
    }
  };

  if (loading || tenantLoading) {
    return (
      <DashboardLayout title="العملاء" subtitle="جاري التحميل...">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="العملاء" subtitle="إدارة بيانات العملاء">
      <Card className="border-border">
        <CardHeader className="flex flex-col space-y-4 pb-4">
          <div className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">قائمة العملاء ({customers.length})</CardTitle>
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="بحث عن عميل..."
                className="pr-10 w-64"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={handleDownloadTemplate}>
              <Download className="w-4 h-4 ml-2" />
              تحميل القالب
            </Button>
            
            <label className="cursor-pointer">
              <input
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={handleFileUpload}
                disabled={importing}
              />
              <Button variant="outline" size="sm" asChild disabled={importing}>
                <span>
                  <Upload className="w-4 h-4 ml-2" />
                  {importing ? "جاري الاستيراد..." : "استيراد Excel"}
                </span>
              </Button>
            </label>
            
            <Button variant="outline" size="sm" onClick={handleExportCustomers}>
              <Download className="w-4 h-4 ml-2" />
              تصدير Excel
            </Button>

            {/* Add Customer Dialog */}
            <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
              if (!open) resetForm();
              setIsAddDialogOpen(open);
            }}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="w-4 h-4 ml-2" />
                  إضافة عميل
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>
                    {editingCustomer ? "تعديل العميل" : "إضافة عميل جديد"}
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="customerName">اسم العميل *</Label>
                    <div className="relative">
                      <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="customerName"
                        placeholder="أدخل اسم العميل"
                        className="pr-10"
                        value={newCustomer.name}
                        onChange={(e) =>
                          setNewCustomer({ ...newCustomer, name: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customerPhone">رقم الهاتف *</Label>
                    <div className="relative">
                      <Phone className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="customerPhone"
                        placeholder="+966501234567"
                        className="pr-10"
                        dir="ltr"
                        value={newCustomer.phone}
                        onChange={(e) =>
                          setNewCustomer({ ...newCustomer, phone: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customerEmail">البريد الإلكتروني (اختياري)</Label>
                    <Input
                      id="customerEmail"
                      type="email"
                      placeholder="example@email.com"
                      dir="ltr"
                      value={newCustomer.email}
                      onChange={(e) =>
                        setNewCustomer({ ...newCustomer, email: e.target.value })
                      }
                    />
                  </div>
                  <Button className="w-full" onClick={handleAddCustomer} disabled={submitting}>
                    {submitting ? "جاري الحفظ..." : editingCustomer ? "حفظ التعديلات" : "إضافة العميل"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">الاسم</TableHead>
                <TableHead className="text-right">رقم الهاتف</TableHead>
                <TableHead className="text-right">البريد</TableHead>
                <TableHead className="text-right">المحادثات</TableHead>
                <TableHead className="text-right">تاريخ الإضافة</TableHead>
                <TableHead className="text-right">الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCustomers.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell className="font-medium">{customer.name}</TableCell>
                  <TableCell dir="ltr" className="text-left">{customer.phone}</TableCell>
                  <TableCell dir="ltr" className="text-left text-muted-foreground">
                    {customer.email || "-"}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1 hover:bg-primary/10"
                      onClick={() => navigate(`/dashboard/conversations?phone=${encodeURIComponent(customer.phone)}`)}
                    >
                      <MessageSquare className="w-4 h-4 text-primary" />
                      <span className="text-primary">{customer.messages_count || 0}</span>
                    </Button>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(customer.created_at)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(customer)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => handleDeleteCustomer(customer.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {filteredCustomers.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              {searchQuery ? "لا يوجد عملاء مطابقين للبحث" : "لا يوجد عملاء بعد. أضف أول عميل!"}
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
};

export default Customers;
