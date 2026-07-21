import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Check, 
  Trash2, 
  MessageSquarePlus,
  ArrowRight
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/useTenant";

interface NewQuestion {
  id: string;
  question: string;
  asked_by: string | null;
  ask_count: number;
  created_at: string;
}

const NewQuestions = () => {
  const navigate = useNavigate();
  const { tenant, loading: tenantLoading } = useTenant();
  const [questions, setQuestions] = useState<NewQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetchQuestions = async () => {
      if (!tenant) return;

      try {
        const { data, error } = await supabase
          .from("new_questions")
          .select("*")
          .eq("tenant_id", tenant.id)
          .order("created_at", { ascending: false });

        if (error) throw error;
        setQuestions(data || []);
      } catch (error) {
        console.error("Error fetching new questions:", error);
        toast.error("حدث خطأ أثناء تحميل الأسئلة");
      } finally {
        setLoading(false);
      }
    };

    if (tenant) {
      fetchQuestions();
    } else if (!tenantLoading) {
      setLoading(false);
    }
  }, [tenant, tenantLoading]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(questions.map(q => q.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    const newSelected = new Set(selectedIds);
    if (checked) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    setSelectedIds(newSelected);
  };

  const handleConvert = async (question: NewQuestion) => {
    if (!tenant) return;

    try {
      // Add question to qa_items with empty answer
      const { error: insertError } = await supabase
        .from("qa_items")
        .insert({
          tenant_id: tenant.id,
          question: question.question,
          answer: "", // Empty answer for user to fill
          type: "general",
        });

      if (insertError) throw insertError;

      // Delete from new_questions
      const { error: deleteError } = await supabase
        .from("new_questions")
        .delete()
        .eq("id", question.id);

      if (deleteError) throw deleteError;

      setQuestions(questions.filter((q) => q.id !== question.id));
      setSelectedIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(question.id);
        return newSet;
      });
      toast.success("تم إضافة السؤال إلى قاعدة المعرفة. يمكنك تعديله وإضافة الإجابة");
    } catch (error) {
      console.error("Error converting question:", error);
      toast.error("حدث خطأ أثناء تحويل السؤال");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from("new_questions").delete().eq("id", id);

      if (error) throw error;

      setQuestions(questions.filter((q) => q.id !== id));
      setSelectedIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
      toast.success("تم حذف السؤال");
    } catch (error) {
      console.error("Error deleting question:", error);
      toast.error("حدث خطأ أثناء الحذف");
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return;

    try {
      const { error } = await supabase
        .from("new_questions")
        .delete()
        .in("id", Array.from(selectedIds));

      if (error) throw error;

      setQuestions(questions.filter((q) => !selectedIds.has(q.id)));
      toast.success(`تم حذف ${selectedIds.size} سؤال`);
      setSelectedIds(new Set());
    } catch (error) {
      console.error("Error deleting questions:", error);
      toast.error("حدث خطأ أثناء الحذف");
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "الآن";
    if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
    if (diffHours < 24) return `منذ ${diffHours} ساعة`;
    return `منذ ${diffDays} يوم`;
  };

  if (loading || tenantLoading) {
    return (
      <DashboardLayout title="الأسئلة الجديدة" subtitle="جاري التحميل...">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </DashboardLayout>
    );
  }

  const allSelected = questions.length > 0 && selectedIds.size === questions.length;
  const someSelected = selectedIds.size > 0 && selectedIds.size < questions.length;

  return (
    <DashboardLayout 
      title="الأسئلة الجديدة" 
      subtitle="أسئلة اكتشفها الوكيل الذكي ولم يجد لها إجابة"
    >
      <Card className="border-border">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <MessageSquarePlus className="w-5 h-5 text-accent" />
              الأسئلة غير المجاب عليها
              <Badge variant="secondary" className="mr-2">
                {questions.length}
              </Badge>
            </CardTitle>
            {selectedIds.size > 0 && (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDeleteSelected}
              >
                <Trash2 className="w-4 h-4 ml-2" />
                حذف المحدد ({selectedIds.size})
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {questions.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={allSelected}
                      onCheckedChange={handleSelectAll}
                      className={someSelected ? "data-[state=checked]:bg-primary/50" : ""}
                    />
                  </TableHead>
                  <TableHead className="text-right w-12">#</TableHead>
                  <TableHead className="text-right">السؤال</TableHead>
                  <TableHead className="text-right">من العميل</TableHead>
                  <TableHead className="text-right">الوقت</TableHead>
                  <TableHead className="text-right w-24">التكرار</TableHead>
                  <TableHead className="text-right w-32">الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {questions.map((question, index) => (
                  <TableRow key={question.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedIds.has(question.id)}
                        onCheckedChange={(checked) => handleSelectOne(question.id, !!checked)}
                      />
                    </TableCell>
                    <TableCell className="font-medium text-muted-foreground">
                      {index + 1}
                    </TableCell>
                    <TableCell className="font-medium">
                      {question.question}
                    </TableCell>
                    <TableCell dir="ltr" className="text-left text-muted-foreground">
                      {question.asked_by || "-"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatTime(question.created_at)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="bg-accent/10 text-accent">
                        {question.ask_count} مرات
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleConvert(question)}
                        >
                          <Check className="w-4 h-4 ml-1" />
                          تحويل
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(question.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-16">
              <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-4">
                <Check className="w-8 h-8 text-accent" />
              </div>
              <h3 className="text-lg font-medium text-foreground mb-2">
                رائع! لا توجد أسئلة جديدة
              </h3>
              <p className="text-muted-foreground mb-6">
                قاعدة المعرفة شاملة وتغطي جميع استفسارات العملاء
              </p>
              <Button variant="outline" onClick={() => navigate("/dashboard/qa")}>
                الذهاب لقاعدة المعرفة
                <ArrowRight className="w-4 h-4 mr-2" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card className="mt-6 border-border bg-muted/30">
        <CardContent className="p-6">
          <h4 className="font-medium text-foreground mb-2">كيف يعمل هذا؟</h4>
          <p className="text-sm text-muted-foreground">
            عندما يسأل العميل سؤالاً لا يجد له الوكيل الذكي إجابة في قاعدة المعرفة، 
            يتم إضافته هنا تلقائياً. عند الضغط على "تحويل"، يتم نقل السؤال إلى قاعدة المعرفة 
            بدون إجابة، ويمكنك تعديله وإضافة الإجابة من هناك.
          </p>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
};

export default NewQuestions;
