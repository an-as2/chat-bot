import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tags, Plus, Pencil, Trash2, Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/useTenant";

export interface QuestionType {
  id: string;
  value: string;
  label: string;
  color: string;
}

const colorOptions = [
  { value: "primary", label: "أزرق", className: "bg-primary/10 text-primary" },
  { value: "accent", label: "أخضر", className: "bg-accent/10 text-accent" },
  { value: "warning", label: "برتقالي", className: "bg-warning/10 text-warning" },
  { value: "success", label: "أخضر فاتح", className: "bg-success/10 text-success" },
  { value: "destructive", label: "أحمر", className: "bg-destructive/10 text-destructive" },
  { value: "muted", label: "رمادي", className: "bg-muted text-muted-foreground" },
];

export const getTypeBadgeColor = (color: string) => {
  const colorMap: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    accent: "bg-accent/10 text-accent",
    warning: "bg-warning/10 text-warning",
    success: "bg-success/10 text-success",
    destructive: "bg-destructive/10 text-destructive",
    muted: "bg-muted text-muted-foreground",
  };
  return colorMap[color] || colorMap.primary;
};

export const QuestionTypesManager = () => {
  const { tenant } = useTenant();
  const [types, setTypes] = useState<QuestionType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<QuestionType | null>(null);
  const [formData, setFormData] = useState({
    value: "",
    label: "",
    color: "primary",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchTypes();
  }, [tenant]);

  const fetchTypes = async () => {
    if (!tenant) return;

    try {
      const { data, error } = await supabase
        .from("question_types")
        .select("*")
        .eq("tenant_id", tenant.id)
        .order("created_at", { ascending: true });

      if (error) throw error;
      setTypes(data || []);
    } catch (error) {
      console.error("Error fetching question types:", error);
      toast.error("حدث خطأ أثناء تحميل أنواع الأسئلة");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({ value: "", label: "", color: "primary" });
    setEditingType(null);
    setIsDialogOpen(false);
  };

  const handleEdit = (type: QuestionType) => {
    setEditingType(type);
    setFormData({
      value: type.value,
      label: type.label,
      color: type.color,
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.value || !formData.label) {
      toast.error("يرجى إدخال المعرف والتسمية");
      return;
    }

    if (!tenant) return;

    // Validate value format (English letters and underscores only)
    if (!/^[a-z_]+$/.test(formData.value)) {
      toast.error("المعرف يجب أن يحتوي على حروف إنجليزية صغيرة وشرطة سفلية فقط");
      return;
    }

    setSaving(true);

    try {
      if (editingType) {
        const { error } = await supabase
          .from("question_types")
          .update({
            value: formData.value,
            label: formData.label,
            color: formData.color,
          })
          .eq("id", editingType.id);

        if (error) throw error;

        setTypes(types.map(t => 
          t.id === editingType.id 
            ? { ...t, ...formData }
            : t
        ));
        toast.success("تم تحديث النوع بنجاح");
      } else {
        const { data, error } = await supabase
          .from("question_types")
          .insert({
            tenant_id: tenant.id,
            value: formData.value,
            label: formData.label,
            color: formData.color,
          })
          .select()
          .single();

        if (error) throw error;

        setTypes([...types, data]);
        toast.success("تم إضافة النوع بنجاح");
      }

      resetForm();
    } catch (error: any) {
      console.error("Error saving question type:", error);
      if (error.code === "23505") {
        toast.error("هذا المعرف موجود بالفعل");
      } else {
        toast.error(error.message || "حدث خطأ أثناء الحفظ");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from("question_types")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setTypes(types.filter(t => t.id !== id));
      toast.success("تم حذف النوع");
    } catch (error: any) {
      console.error("Error deleting question type:", error);
      toast.error(error.message || "حدث خطأ أثناء الحذف");
    }
  };

  if (loading) {
    return (
      <Card className="border-border">
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Tags className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">أنواع الأسئلة</CardTitle>
              <CardDescription>إدارة تصنيفات الأسئلة والأجوبة</CardDescription>
            </div>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            if (!open) resetForm();
            setIsDialogOpen(open);
          }}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="w-4 h-4 ml-2" />
                إضافة نوع
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {editingType ? "تعديل النوع" : "إضافة نوع جديد"}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>المعرف (بالإنجليزية) *</Label>
                  <Input
                    placeholder="مثال: shipping"
                    dir="ltr"
                    value={formData.value}
                    onChange={(e) =>
                      setFormData({ ...formData, value: e.target.value.toLowerCase() })
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    حروف إنجليزية صغيرة وشرطة سفلية فقط
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>التسمية (بالعربية) *</Label>
                  <Input
                    placeholder="مثال: شحن"
                    value={formData.label}
                    onChange={(e) =>
                      setFormData({ ...formData, label: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>اللون</Label>
                  <Select
                    value={formData.color}
                    onValueChange={(value) =>
                      setFormData({ ...formData, color: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {colorOptions.map((color) => (
                        <SelectItem key={color.value} value={color.value}>
                          <div className="flex items-center gap-2">
                            <span className={`w-3 h-3 rounded-full ${color.className.split(' ')[0]}`} />
                            {color.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>معاينة</Label>
                  <div className="p-3 bg-muted/50 rounded-lg">
                    <Badge variant="secondary" className={getTypeBadgeColor(formData.color)}>
                      {formData.label || "تسمية النوع"}
                    </Badge>
                  </div>
                </div>
                <Button className="w-full" onClick={handleSubmit} disabled={saving}>
                  <Save className="w-4 h-4 ml-2" />
                  {saving ? "جاري الحفظ..." : editingType ? "حفظ التعديلات" : "إضافة النوع"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {types.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Tags className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p>لا توجد أنواع. أضف نوعاً جديداً للبدء.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">المعرف</TableHead>
                <TableHead className="text-right">التسمية</TableHead>
                <TableHead className="text-right">اللون</TableHead>
                <TableHead className="text-right w-24">الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {types.map((type) => (
                <TableRow key={type.id}>
                  <TableCell className="font-mono text-sm" dir="ltr">
                    {type.value}
                  </TableCell>
                  <TableCell>{type.label}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={getTypeBadgeColor(type.color)}>
                      {type.label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(type)}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => handleDelete(type.id)}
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
  );
};

export default QuestionTypesManager;
