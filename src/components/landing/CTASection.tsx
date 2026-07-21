import { Button } from "@/components/ui/button";
import { ArrowLeft, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const CTASection = () => {
  const navigate = useNavigate();

  return (
    <section className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 gradient-hero" />
      <div className="absolute inset-0 tech-grid opacity-20" />
      
      {/* Glow Effects */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-accent/30 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary/30 rounded-full blur-3xl" />

      <div className="container relative z-10">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-effect mb-6">
            <Sparkles className="w-4 h-4 text-accent" />
            <span className="text-sm text-white/90">ابدأ رحلتك الآن</span>
          </div>
          
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">
            جاهز لتحويل خدمة العملاء
            <br />
            <span className="gradient-text">إلى تجربة استثنائية؟</span>
          </h2>
          
          <p className="text-lg text-white/70 mb-10">
            انضم إلى مئات الشركات التي تستخدم منصتنا لتقديم خدمة عملاء ذكية ومميزة
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button variant="hero" size="xl" onClick={() => navigate("/register")}>
              إنشاء حساب مجاني
              <ArrowLeft className="w-5 h-5 mr-2" />
            </Button>
            <Button variant="glass" size="xl">
              تواصل معنا
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-8 mt-16 pt-16 border-t border-white/10">
            <div>
              <div className="text-3xl md:text-4xl font-bold text-white mb-2">+500</div>
              <div className="text-sm text-white/60">شركة نشطة</div>
            </div>
            <div>
              <div className="text-3xl md:text-4xl font-bold text-white mb-2">+1M</div>
              <div className="text-sm text-white/60">رسالة شهرياً</div>
            </div>
            <div>
              <div className="text-3xl md:text-4xl font-bold text-white mb-2">99%</div>
              <div className="text-sm text-white/60">رضا العملاء</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
