import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Search, 
  Plus, 
  Pencil, 
  Trash2, 
  Download, 
  Upload,
  Link as LinkIcon,
  FileText
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/useTenant";
import { useQuestionTypes } from "@/hooks/useQuestionTypes";

interface QAItem {
  id: string;
  question: string;
  answer: string;
  link: string | null;
  details: string | null;
  type: string;
  created_at: string;
}

const QA = () => {
  const { tenant, loading: tenantLoading } = useTenant();
  const { types: qaTypes, loading: typesLoading, getTypeLabel, getTypeBadgeColor } = useQuestionTypes();
  const [qaItems, setQaItems] = useState<QAItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<QAItem | null>(null);
  const [formData, setFormData] = useState({
    question: "",
    answer: "",
    link: "",
    details: "",
    type: "general",
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importPreview, setImportPreview] = useState<Array<{
    question: string;
    answer: string;
    link?: string;
    details?: string;
    type?: string;
  }>>([]);

  useEffect(() => {
    const fetchQA = async () => {
      if (!tenant) return;

      try {
        const { data, error } = await supabase
          .from("qa_items")
          .select("*")
          .eq("tenant_id", tenant.id)
          .order("created_at", { ascending: false });

        if (error) throw error;
        setQaItems(data || []);
      } catch (error) {
        console.error("Error fetching QA items:", error);
        toast.error("حدث خطأ أثناء تحميل الأسئلة");
      } finally {
        setLoading(false);
      }
    };

    if (tenant) {
      fetchQA();
    } else if (!tenantLoading) {
      setLoading(false);
    }
  }, [tenant, tenantLoading]);

  const filteredItems = qaItems.filter((item) => {
    const matchesSearch =
      item.question.includes(searchQuery) ||
      item.answer.includes(searchQuery);
    const matchesType = filterType === "all" || item.type === filterType;
    return matchesSearch && matchesType;
  });

  const handleSubmit = async () => {
    if (!formData.question || !formData.answer) {
      toast.error("يرجى إدخال السؤال والجواب");
      return;
    }

    if (!tenant) {
      toast.error("لم يتم العثور على المستأجر");
      return;
    }

    setSubmitting(true);

    try {
      if (editingItem) {
        const { error } = await supabase
          .from("qa_items")
          .update({
            question: formData.question,
            answer: formData.answer,
            link: formData.link || null,
            details: formData.details || null,
            type: formData.type as any,
          })
          .eq("id", editingItem.id);

        if (error) throw error;

        setQaItems(
          qaItems.map((item) =>
            item.id === editingItem.id
              ? { ...item, ...formData }
              : item
          )
        );
        toast.success("تم تحديث السؤال بنجاح");
      } else {
        const { data, error } = await supabase
          .from("qa_items")
          .insert({
            tenant_id: tenant.id,
            question: formData.question,
            answer: formData.answer,
            link: formData.link || null,
            details: formData.details || null,
            type: formData.type as any,
          })
          .select()
          .single();

        if (error) throw error;

        setQaItems([data, ...qaItems]);
        toast.success("تم إضافة السؤال بنجاح");
      }

      resetForm();
    } catch (error: any) {
      console.error("Error saving QA item:", error);
      toast.error(error.message || "حدث خطأ أثناء الحفظ");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      question: "",
      answer: "",
      link: "",
      details: "",
      type: "general",
    });
    setEditingItem(null);
    setIsAddDialogOpen(false);
  };

  const handleEdit = (item: QAItem) => {
    setEditingItem(item);
    setFormData({
      question: item.question,
      answer: item.answer,
      link: item.link || "",
      details: item.details || "",
      type: item.type,
    });
    setIsAddDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from("qa_items").delete().eq("id", id);

      if (error) throw error;

      setQaItems(qaItems.filter((item) => item.id !== id));
      toast.success("تم حذف السؤال");
    } catch (error) {
      console.error("Error deleting QA item:", error);
      toast.error("حدث خطأ أثناء الحذف");
    }
  };

  const handleExport = () => {
    const data = qaItems.map((item, index) => ({
      رقم: index + 1,
      السؤال: item.question,
      الجواب: item.answer,
      الرابط: item.link || "",
      التفاصيل: item.details || "",
      النوع: getTypeLabel(item.type),
    }));
    
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + 
      Object.keys(data[0]).join(",") + "\n" +
      data.map(row => Object.values(row).map(v => `"${v}"`).join(",")).join("\n");
    
    const link = document.createElement("a");
    link.href = encodeURI(csvContent);
    link.download = "questions_answers.csv";
    link.click();
    
    toast.success("تم تصدير البيانات بنجاح");
  };

  const mapTypeFromArabicLabel = (arabicType: string): string => {
    // Find type by label match
    const matchedType = qaTypes.find(t => t.label === arabicType);
    return matchedType?.value || 'general';
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validExtensions = ['.xlsx', '.xls'];
    const fileExtension = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
    
    if (!validExtensions.includes(fileExtension)) {
      toast.error("يرجى رفع ملف Excel فقط (.xlsx أو .xls)");
      return;
    }

    try {
      const XLSX = await import('xlsx');
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      
      // Get first sheet
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      // Convert to JSON
      const rows: Array<Record<string, string>> = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
      
      const mapped = rows
        .filter(row => row['السؤال'] || row['question'])
        .map(row => ({
          question: row['السؤال'] || row['question'] || '',
          answer: row['الجواب'] || row['answer'] || '',
          link: row['الرابط'] || row['link'] || '',
          details: row['التفاصيل'] || row['details'] || '',
          type: mapTypeFromArabicLabel(row['النوع'] || '') || row['type'] || 'general',
        }));
      
      if (mapped.length === 0) {
        toast.error("لم يتم العثور على بيانات صالحة. تأكد من أن الملف يحتوي على عمود 'السؤال'");
        return;
      }
      
      setImportPreview(mapped);
      toast.success(`تم تحميل ${mapped.length} سؤال للمراجعة`);
    } catch (error) {
      console.error("Error parsing Excel:", error);
      toast.error("حدث خطأ أثناء قراءة الملف");
    }
    
    // Reset input
    event.target.value = '';
  };

  const handleImport = async () => {
    if (!tenant || importPreview.length === 0) return;
    
    setImporting(true);
    
    try {
      const itemsToInsert = importPreview.map(item => ({
        tenant_id: tenant.id,
        question: item.question,
        answer: item.answer,
        link: item.link || null,
        details: item.details || null,
        type: (item.type || 'general') as any,
      }));

      const { data, error } = await supabase
        .from("qa_items")
        .insert(itemsToInsert)
        .select();

      if (error) throw error;

      setQaItems([...(data || []), ...qaItems]);
      setImportPreview([]);
      setIsImportDialogOpen(false);
      toast.success(`تم استيراد ${data?.length || 0} سؤال بنجاح`);
    } catch (error: any) {
      console.error("Error importing QA items:", error);
      toast.error(error.message || "حدث خطأ أثناء الاستيراد");
    } finally {
      setImporting(false);
    }
  };

  const removeFromPreview = (index: number) => {
    setImportPreview(prev => prev.filter((_, i) => i !== index));
  };

  if (loading || tenantLoading || typesLoading) {
    return (
      <DashboardLayout title="الأسئلة والأجوبة" subtitle="جاري التحميل...">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="الأسئلة والأجوبة" subtitle="قاعدة المعرفة للبوت">
      <Card className="border-border">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="text-lg">قائمة الأسئلة ({qaItems.length})</CardTitle>
          <div className="flex items-center gap-4 flex-wrap">
            {/* Search */}
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="بحث..."
                className="pr-10 w-48"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Filter */}
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="النوع" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">الكل</SelectItem>
                {qaTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Import */}
            <Dialog open={isImportDialogOpen} onOpenChange={(open) => {
              if (!open) setImportPreview([]);
              setIsImportDialogOpen(open);
            }}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Upload className="w-4 h-4 ml-2" />
                  استيراد
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
                <DialogHeader>
                  <DialogTitle>استيراد الأسئلة والأجوبة</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4 flex-1 overflow-hidden flex flex-col">
                  {importPreview.length === 0 ? (
                    <div className="space-y-4">
                      <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                        <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                        <p className="text-muted-foreground mb-4">
                          ارفع ملف Excel يحتوي على الأسئلة والأجوبة
                        </p>
                        <div className="flex items-center justify-center gap-2">
                          <Label htmlFor="excel-upload" className="cursor-pointer">
                            <Button asChild>
                              <span>
                                <Upload className="w-4 h-4 ml-2" />
                                اختر ملف Excel
                              </span>
                            </Button>
                          </Label>
                          <Button
                            variant="outline"
                            onClick={async () => {
                              const XLSX = await import('xlsx');
                              const templateData = [
                                { 'السؤال': 'ما هي ساعات العمل؟', 'الجواب': 'نعمل من 9 صباحاً حتى 6 مساءً', 'الرابط': '', 'التفاصيل': '', 'النوع': 'عام' },
                                { 'السؤال': 'كيف يمكنني التواصل معكم؟', 'الجواب': 'يمكنك التواصل عبر الهاتف أو البريد الإلكتروني', 'الرابط': '', 'التفاصيل': '', 'النوع': 'عام' },
                              ];
                              const ws = XLSX.utils.json_to_sheet(templateData);
                              const wb = XLSX.utils.book_new();
                              XLSX.utils.book_append_sheet(wb, ws, 'الأسئلة والأجوبة');
                              XLSX.writeFile(wb, 'qa_template.xlsx');
                              toast.success('تم تحميل القالب');
                            }}
                          >
                            <Download className="w-4 h-4 ml-2" />
                            تحميل القالب
                          </Button>
                        </div>
                        <Input
                          id="excel-upload"
                          type="file"
                          accept=".xlsx,.xls"
                          className="hidden"
                          onChange={handleFileUpload}
                        />
                      </div>
                      <div className="bg-muted/50 rounded-lg p-4 text-sm">
                        <p className="font-medium mb-2">تنسيق الملف المطلوب:</p>
                        <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                          <li>الأعمدة المطلوبة: <code className="bg-muted px-1 rounded">السؤال</code>, <code className="bg-muted px-1 rounded">الجواب</code></li>
                          <li>أعمدة اختيارية: <code className="bg-muted px-1 rounded">الرابط</code>, <code className="bg-muted px-1 rounded">التفاصيل</code>, <code className="bg-muted px-1 rounded">النوع</code></li>
                          <li>حمّل القالب الجاهز للحصول على التنسيق الصحيح</li>
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-muted-foreground">
                          {importPreview.length} سؤال جاهز للاستيراد
                        </p>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setImportPreview([])}
                        >
                          إعادة اختيار الملف
                        </Button>
                      </div>
                      <div className="border rounded-lg overflow-auto flex-1 max-h-[300px]">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-right w-12">#</TableHead>
                              <TableHead className="text-right">السؤال</TableHead>
                              <TableHead className="text-right">الجواب</TableHead>
                              <TableHead className="text-right w-20">النوع</TableHead>
                              <TableHead className="text-right w-12"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {importPreview.map((item, index) => (
                              <TableRow key={index}>
                                <TableCell className="text-muted-foreground">
                                  {index + 1}
                                </TableCell>
                                <TableCell className="max-w-[200px] truncate">
                                  {item.question}
                                </TableCell>
                                <TableCell className="max-w-[200px] truncate text-muted-foreground">
                                  {item.answer}
                                </TableCell>
                                <TableCell>
                                  <Badge variant="secondary" className={getTypeBadgeColor(item.type || 'general')}>
                                    {getTypeLabel(item.type || 'general')}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-destructive hover:text-destructive"
                                    onClick={() => removeFromPreview(index)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                      <Button 
                        className="w-full" 
                        onClick={handleImport}
                        disabled={importing || importPreview.length === 0}
                      >
                        {importing ? "جاري الاستيراد..." : `استيراد ${importPreview.length} سؤال`}
                      </Button>
                    </>
                  )}
                </div>
              </DialogContent>
            </Dialog>

            {/* Export */}
            <Button variant="outline" onClick={handleExport} disabled={qaItems.length === 0}>
              <Download className="w-4 h-4 ml-2" />
              تصدير
            </Button>

            {/* Add Dialog */}
            <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
              if (!open) resetForm();
              setIsAddDialogOpen(open);
            }}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 ml-2" />
                  إضافة سؤال
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>
                    {editingItem ? "تعديل السؤال" : "إضافة سؤال جديد"}
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label>السؤال *</Label>
                    <Input
                      placeholder="أدخل السؤال"
                      value={formData.question}
                      onChange={(e) =>
                        setFormData({ ...formData, question: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>الجواب *</Label>
                    <Textarea
                      placeholder="أدخل الجواب"
                      rows={3}
                      value={formData.answer}
                      onChange={(e) =>
                        setFormData({ ...formData, answer: e.target.value })
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>الرابط (اختياري)</Label>
                      <div className="relative">
                        <LinkIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          placeholder="https://..."
                          className="pr-10"
                          dir="ltr"
                          value={formData.link}
                          onChange={(e) =>
                            setFormData({ ...formData, link: e.target.value })
                          }
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>النوع</Label>
                      <Select
                        value={formData.type}
                        onValueChange={(value) =>
                          setFormData({ ...formData, type: value })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {qaTypes.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>تفاصيل إضافية (اختياري)</Label>
                    <Textarea
                      placeholder="أدخل أي تفاصيل إضافية"
                      rows={2}
                      value={formData.details}
                      onChange={(e) =>
                        setFormData({ ...formData, details: e.target.value })
                      }
                    />
                  </div>
                  <Button className="w-full" onClick={handleSubmit} disabled={submitting}>
                    {submitting ? "جاري الحفظ..." : editingItem ? "حفظ التعديلات" : "إضافة السؤال"}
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
                <TableHead className="text-right w-16">#</TableHead>
                <TableHead className="text-right">السؤال</TableHead>
                <TableHead className="text-right">الجواب</TableHead>
                <TableHead className="text-right w-24">النوع</TableHead>
                <TableHead className="text-right w-16">رابط</TableHead>
                <TableHead className="text-right w-24">الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((item, index) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium text-muted-foreground">
                    {index + 1}
                  </TableCell>
                  <TableCell className="font-medium max-w-xs truncate">
                    {item.question}
                  </TableCell>
                  <TableCell className="max-w-sm truncate text-muted-foreground">
                    {item.answer}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={getTypeBadgeColor(item.type)}>
                      {getTypeLabel(item.type)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        <LinkIcon className="w-4 h-4" />
                      </a>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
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
                        className="text-destructive hover:text-destructive"
                        onClick={() => handleDelete(item.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {filteredItems.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>{searchQuery ? "لا توجد أسئلة مطابقة للبحث" : "لا توجد أسئلة بعد. أضف أول سؤال!"}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
};

export default QA;
