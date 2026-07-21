import { 
  LayoutDashboard, 
  Users, 
  HelpCircle, 
  MessageSquarePlus,
  MessageSquare,
  Settings,
  Bot,
  LogOut,
  ChevronLeft,
  ShoppingBag,
  Tag,
  Shield
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTenant } from "@/hooks/useTenant";
import { useNewQuestionsCount } from "@/hooks/useNewQuestionsCount";
import { useAdminAuth } from "@/hooks/useAdminAuth";

const menuItems = [
  { 
    icon: LayoutDashboard, 
    label: "لوحة التحكم", 
    path: "/dashboard" 
  },
  { 
    icon: Users, 
    label: "العملاء", 
    path: "/dashboard/customers" 
  },
  { 
    icon: ShoppingBag, 
    label: "المنتجات والخدمات", 
    path: "/dashboard/products-services" 
  },
  { 
    icon: Tag, 
    label: "العروض", 
    path: "/dashboard/offers" 
  },
  {
    icon: HelpCircle, 
    label: "الأسئلة والأجوبة", 
    path: "/dashboard/qa" 
  },
  { 
    icon: MessageSquarePlus, 
    label: "الأسئلة الجديدة", 
    path: "/dashboard/new-questions" 
  },
  { 
    icon: MessageSquare, 
    label: "المحادثات", 
    path: "/dashboard/conversations" 
  },
  { 
    icon: Settings, 
    label: "الإعدادات", 
    path: "/dashboard/settings" 
  },
];

export const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signOut } = useAuth();
  const { tenant } = useTenant();
  const { data: newQuestionsCount = 0 } = useNewQuestionsCount();
  const { isSuperAdmin } = useAdminAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  const handleAdminClick = () => {
    navigate("/admin");
  };

  return (
    <aside 
      className={cn(
        "h-screen bg-sidebar border-l border-sidebar-border flex flex-col transition-all duration-300",
        isCollapsed ? "w-20" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center justify-between">
          <div 
            className="flex items-center gap-3 cursor-pointer" 
            onClick={() => navigate("/")}
          >
            <div className="w-10 h-10 rounded-xl gradient-accent flex items-center justify-center shrink-0">
              <Bot className="w-6 h-6 text-accent-foreground" />
            </div>
            {!isCollapsed && (
              <div>
                <span className="text-lg font-bold text-sidebar-foreground block">رسائل AI</span>
                {tenant && (
                  <span className="text-xs text-sidebar-foreground/60 block truncate max-w-32">
                    {tenant.name}
                  </span>
                )}
              </div>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="text-sidebar-foreground hover:bg-sidebar-accent"
            onClick={() => setIsCollapsed(!isCollapsed)}
          >
            <ChevronLeft className={cn(
              "w-5 h-5 transition-transform",
              isCollapsed && "rotate-180"
            )} />
          </Button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          const isNewQuestions = item.path === "/dashboard/new-questions";
          const showBadge = isNewQuestions && newQuestionsCount > 0;
          
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
                isActive 
                  ? "bg-sidebar-primary text-sidebar-primary-foreground" 
                  : "text-sidebar-foreground hover:bg-sidebar-accent",
                isCollapsed && "justify-center px-3"
              )}
            >
              <div className="relative">
                <item.icon className="w-5 h-5 shrink-0" />
                {showBadge && isCollapsed && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-destructive rounded-full" />
                )}
              </div>
              {!isCollapsed && (
                <span className="font-medium flex-1 text-right">{item.label}</span>
              )}
              {showBadge && !isCollapsed && (
                <Badge variant="destructive" className="text-xs px-2 py-0.5 min-w-[20px] justify-center">
                  {newQuestionsCount > 99 ? "99+" : newQuestionsCount}
                </Badge>
              )}
            </button>
          );
        })}
      </nav>

      {/* Admin Link */}
      {isSuperAdmin && (
        <div className="px-4 pb-2">
          <button
            onClick={handleAdminClick}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-purple-500/10 text-purple-500 hover:bg-purple-500/20 transition-all duration-200",
              isCollapsed && "justify-center px-3"
            )}
          >
            <Shield className="w-5 h-5 shrink-0" />
            {!isCollapsed && <span className="font-medium">لوحة المدير</span>}
          </button>
        </div>
      )}

      {/* Logout */}
      <div className="p-4 border-t border-sidebar-border">
        <button
          onClick={handleLogout}
          className={cn(
            "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sidebar-foreground hover:bg-sidebar-accent transition-all duration-200",
            isCollapsed && "justify-center px-3"
          )}
        >
          <LogOut className="w-5 h-5 shrink-0" />
          {!isCollapsed && <span className="font-medium">تسجيل الخروج</span>}
        </button>
      </div>
    </aside>
  );
};
