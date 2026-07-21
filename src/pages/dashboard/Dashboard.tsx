import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Users, 
  MessageSquare, 
  HelpCircle, 
  TrendingUp,
  ArrowUpRight
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/useTenant";
import { useNavigate } from "react-router-dom";

interface Stats {
  customersCount: number;
  qaCount: number;
  newQuestionsCount: number;
  conversationsCount: number;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { tenant, loading: tenantLoading } = useTenant();
  const [stats, setStats] = useState<Stats>({
    customersCount: 0,
    qaCount: 0,
    newQuestionsCount: 0,
    conversationsCount: 0,
  });
  const [recentConversations, setRecentConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      if (!tenant) return;

      try {
        // Fetch counts
        const [customersRes, qaRes, newQuestionsRes, conversationsRes] = await Promise.all([
          supabase.from("customers").select("id", { count: "exact", head: true }).eq("tenant_id", tenant.id),
          supabase.from("qa_items").select("id", { count: "exact", head: true }).eq("tenant_id", tenant.id),
          supabase.from("new_questions").select("id", { count: "exact", head: true }).eq("tenant_id", tenant.id),
          supabase.from("conversations").select("id", { count: "exact", head: true }).eq("tenant_id", tenant.id),
        ]);

        setStats({
          customersCount: customersRes.count || 0,
          qaCount: qaRes.count || 0,
          newQuestionsCount: newQuestionsRes.count || 0,
          conversationsCount: conversationsRes.count || 0,
        });

        // Fetch recent conversations with customer info
        const { data: conversations } = await supabase
          .from("conversations")
          .select(`
            id,
            created_at,
            customers (name)
          `)
          .eq("tenant_id", tenant.id)
          .order("created_at", { ascending: false })
          .limit(4);

        if (conversations) {
          // Fetch last message for each conversation
          const conversationsWithMessages = await Promise.all(
            conversations.map(async (conv) => {
              const { data: messages } = await supabase
                .from("messages")
                .select("content, created_at")
                .eq("conversation_id", conv.id)
                .order("created_at", { ascending: false })
                .limit(1);

              return {
                ...conv,
                lastMessage: messages?.[0]?.content || "لا توجد رسائل",
                lastMessageTime: messages?.[0]?.created_at,
              };
            })
          );

          setRecentConversations(conversationsWithMessages);
        }
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setLoading(false);
      }
    };

    if (tenant) {
      fetchStats();
    } else if (!tenantLoading) {
      setLoading(false);
    }
  }, [tenant, tenantLoading]);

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

  const statsCards = [
    {
      title: "إجمالي العملاء",
      value: stats.customersCount.toString(),
      icon: Users,
      path: "/dashboard/customers",
    },
    {
      title: "المحادثات",
      value: stats.conversationsCount.toString(),
      icon: MessageSquare,
      path: "/dashboard/conversations",
    },
    {
      title: "الأسئلة المحفوظة",
      value: stats.qaCount.toString(),
      icon: HelpCircle,
      path: "/dashboard/qa",
    },
    {
      title: "أسئلة جديدة",
      value: stats.newQuestionsCount.toString(),
      icon: TrendingUp,
      path: "/dashboard/new-questions",
    },
  ];

  if (loading || tenantLoading) {
    return (
      <DashboardLayout title="لوحة التحكم" subtitle="جاري التحميل...">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="لوحة التحكم" subtitle={`مرحباً بك في ${tenant?.name || "لوحة التحكم"}`}>
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statsCards.map((stat) => (
          <Card 
            key={stat.title} 
            className="border-border hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => navigate(stat.path)}
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                  <stat.icon className="w-6 h-6 text-accent" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-success" />
              </div>
              <div className="text-2xl font-bold text-foreground mb-1">
                {stat.value}
              </div>
              <div className="text-sm text-muted-foreground">
                {stat.title}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Conversations */}
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-lg">آخر المحادثات</CardTitle>
          </CardHeader>
          <CardContent>
            {recentConversations.length > 0 ? (
              <div className="space-y-4">
                {recentConversations.map((conv) => (
                  <div 
                    key={conv.id}
                    onClick={() => navigate(`/dashboard/conversations/${conv.id}`)}
                    className="flex items-start gap-4 p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-sm font-medium text-primary">
                        {conv.customers?.name?.charAt(0) || "؟"}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-foreground">
                          {conv.customers?.name || "عميل غير معروف"}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatTime(conv.lastMessageTime || conv.created_at)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">{conv.lastMessage}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>لا توجد محادثات بعد</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-lg">إجراءات سريعة</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => navigate("/dashboard/qa")}
                className="p-6 rounded-xl bg-primary/10 hover:bg-primary/20 transition-colors text-center group"
              >
                <HelpCircle className="w-8 h-8 text-primary mx-auto mb-2 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-medium text-foreground">إضافة سؤال</span>
              </button>
              <button 
                onClick={() => navigate("/dashboard/customers")}
                className="p-6 rounded-xl bg-accent/10 hover:bg-accent/20 transition-colors text-center group"
              >
                <Users className="w-8 h-8 text-accent mx-auto mb-2 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-medium text-foreground">إضافة عميل</span>
              </button>
            </div>
            
            <div className="p-4 rounded-xl bg-muted/50">
              <h4 className="font-medium text-foreground mb-2">نصيحة اليوم</h4>
              <p className="text-sm text-muted-foreground">
                أضف المزيد من الأسئلة الشائعة لتحسين دقة ردود البوت على استفسارات العملاء.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
