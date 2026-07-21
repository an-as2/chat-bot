import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { format, formatDistanceToNow } from "date-fns";
import { ar } from "date-fns/locale";
import { Building2, ToggleLeft, ToggleRight, Trash2, RefreshCw, Clock } from "lucide-react";

interface Tenant {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  status: string | null;
  created_at: string;
  updated_at: string;
  last_login_at?: string | null;
  owner_name?: string | null;
}

const AdminTenants = () => {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const { toast } = useToast();

  const fetchTenants = async () => {
    setLoading(true);
    try {
      // Fetch tenants with profile info for last_login_at
      const { data: tenantsData, error: tenantsError } = await supabase
        .from("tenants")
        .select("*")
        .order("created_at", { ascending: false });

      if (tenantsError) throw tenantsError;

      // Fetch profiles to get last_login_at for each tenant
      const { data: profilesData, error: profilesError } = await supabase
        .from("profiles")
        .select("tenant_id, last_login_at, full_name");

      if (profilesError) throw profilesError;

      // Combine tenant data with last_login_at from profiles
      const tenantsWithLogin = (tenantsData || []).map(tenant => {
        const profile = profilesData?.find(p => p.tenant_id === tenant.id);
        return {
          ...tenant,
          last_login_at: profile?.last_login_at,
          owner_name: profile?.full_name,
        };
      });

      setTenants(tenantsWithLogin);
    } catch (error) {
      console.error("Error fetching tenants:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء جلب بيانات المستأجرين",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  const toggleStatus = async (tenant: Tenant) => {
    const newStatus = tenant.status === "active" ? "suspended" : "active";
    try {
      const { error } = await supabase
        .from("tenants")
        .update({ status: newStatus })
        .eq("id", tenant.id);

      if (error) throw error;

      setTenants(tenants.map(t => 
        t.id === tenant.id ? { ...t, status: newStatus } : t
      ));

      toast({
        title: "تم التحديث",
        description: `تم ${newStatus === "active" ? "تفعيل" : "تعليق"} المستأجر بنجاح`,
      });
    } catch (error) {
      console.error("Error updating tenant status:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء تحديث حالة المستأجر",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async () => {
    if (!selectedTenant) return;

    try {
      const { error } = await supabase
        .from("tenants")
        .delete()
        .eq("id", selectedTenant.id);

      if (error) throw error;

      setTenants(tenants.filter(t => t.id !== selectedTenant.id));
      toast({
        title: "تم الحذف",
        description: "تم حذف المستأجر بنجاح",
      });
    } catch (error) {
      console.error("Error deleting tenant:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء حذف المستأجر",
        variant: "destructive",
      });
    } finally {
      setDeleteDialogOpen(false);
      setSelectedTenant(null);
    }
  };

  const formatLastLogin = (lastLogin: string | null | undefined) => {
    if (!lastLogin) return "لم يسجل الدخول بعد";
    const date = new Date(lastLogin);
    const formattedDate = format(date, "dd MMM yyyy", { locale: ar });
    const formattedTime = format(date, "hh:mm a", { locale: ar });
    const relative = formatDistanceToNow(date, { addSuffix: true, locale: ar });
    return (
      <div className="text-sm">
        <div className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {formattedDate} - {formattedTime}
        </div>
        <div className="text-xs text-muted-foreground">{relative}</div>
      </div>
    );
  };

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20">نشط</Badge>;
      case "suspended":
        return <Badge className="bg-red-500/10 text-red-500 hover:bg-red-500/20">معلق</Badge>;
      default:
        return <Badge variant="secondary">غير محدد</Badge>;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">إدارة المستأجرين</h1>
            <p className="text-muted-foreground mt-2">
              عرض وإدارة جميع المستأجرين في النظام
            </p>
          </div>
          <Button onClick={fetchTenants} variant="outline" className="gap-2">
            <RefreshCw className="w-4 h-4" />
            تحديث
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              قائمة المستأجرين ({tenants.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
              </div>
            ) : tenants.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                لا يوجد مستأجرين حالياً
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>الاسم</TableHead>
                    <TableHead>البريد الإلكتروني</TableHead>
                    <TableHead>الهاتف</TableHead>
                    <TableHead>الحالة</TableHead>
                    <TableHead>آخر دخول</TableHead>
                    <TableHead>تاريخ الإنشاء</TableHead>
                    <TableHead>الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tenants.map((tenant) => (
                    <TableRow key={tenant.id}>
                      <TableCell className="font-medium">{tenant.name}</TableCell>
                      <TableCell>{tenant.email || "-"}</TableCell>
                      <TableCell>{tenant.phone || "-"}</TableCell>
                      <TableCell>{getStatusBadge(tenant.status)}</TableCell>
                      <TableCell>{formatLastLogin(tenant.last_login_at)}</TableCell>
                      <TableCell>
                        {format(new Date(tenant.created_at), "dd MMM yyyy", { locale: ar })}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => toggleStatus(tenant)}
                            title={tenant.status === "active" ? "تعليق" : "تفعيل"}
                          >
                            {tenant.status === "active" ? (
                              <ToggleRight className="w-5 h-5 text-green-500" />
                            ) : (
                              <ToggleLeft className="w-5 h-5 text-muted-foreground" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => {
                              setSelectedTenant(tenant);
                              setDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>هل أنت متأكد من حذف هذا المستأجر؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف المستأجر "{selectedTenant?.name}" وجميع البيانات المرتبطة به بشكل نهائي.
              هذا الإجراء لا يمكن التراجع عنه.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default AdminTenants;
