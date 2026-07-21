import { Button } from "@/components/ui/button";
import { Bot, Menu, X } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

export const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-effect">
      <div className="container flex items-center justify-between h-16">
        {/* Logo */}
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/")}>
          <div className="w-10 h-10 rounded-xl gradient-accent flex items-center justify-center">
            <Bot className="w-6 h-6 text-accent-foreground" />
          </div>
          <span className="text-xl font-bold text-foreground">رسائل AI</span>
        </div>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center gap-8">
          <a href="#features" className="text-muted-foreground hover:text-foreground transition-colors">
            المميزات
          </a>
          <a href="#pricing" className="text-muted-foreground hover:text-foreground transition-colors">
            الأسعار
          </a>
          <a href="#contact" className="text-muted-foreground hover:text-foreground transition-colors">
            تواصل معنا
          </a>
        </div>

        {/* Auth Buttons */}
        <div className="hidden md:flex items-center gap-3">
          <Button variant="ghost" onClick={() => navigate("/login")}>
            تسجيل الدخول
          </Button>
          <Button variant="default" onClick={() => navigate("/register")}>
            إنشاء حساب
          </Button>
        </div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden p-2"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? (
            <X className="w-6 h-6 text-foreground" />
          ) : (
            <Menu className="w-6 h-6 text-foreground" />
          )}
        </button>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden glass-effect border-t border-border">
          <div className="container py-4 space-y-4">
            <a href="#features" className="block text-muted-foreground hover:text-foreground transition-colors">
              المميزات
            </a>
            <a href="#pricing" className="block text-muted-foreground hover:text-foreground transition-colors">
              الأسعار
            </a>
            <a href="#contact" className="block text-muted-foreground hover:text-foreground transition-colors">
              تواصل معنا
            </a>
            <div className="flex flex-col gap-2 pt-4 border-t border-border">
              <Button variant="ghost" className="w-full" onClick={() => navigate("/login")}>
                تسجيل الدخول
              </Button>
              <Button variant="default" className="w-full" onClick={() => navigate("/register")}>
                إنشاء حساب
              </Button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};
